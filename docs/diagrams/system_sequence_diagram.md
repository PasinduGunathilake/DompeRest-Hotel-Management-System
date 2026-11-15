# Grand Plaza Hotel Management System (HMS) — Comprehensive End-to-End Sequence Diagram

This document contains the complete enterprise UML Sequence Diagram for the **Grand Plaza Hotel Management System (HMS)**, incorporating all system roles and architectural tiers.

---

## 1. Sequence Diagram (Mermaid)

```mermaid
sequenceDiagram
    autonumber
    
    %% =========================================================================
    %% ACTORS (ALL SYSTEM ROLES)
    %% =========================================================================
    actor Guest as Hotel Guest<br/>(External)
    actor Receptionist as Front Desk<br/>Receptionist
    actor Cooker as Kitchen Cook<br/>(Cooker)
    actor Cleaner as Housekeeper<br/>(Cleaner)
    actor Manager as Operations<br/>Manager
    actor Owner as Hotel Owner /<br/>System Admin

    %% =========================================================================
    %% SYSTEM PARTICIPANTS & LIFELINES
    %% =========================================================================
    participant UI as Frontend Portals<br/>(Next.js Client)
    participant Gateway as API Gateway &<br/>NextAuth Middleware
    participant Services as Domain Services<br/>(Billing, Task, PDF, Notif)
    participant DB as Prisma ORM &<br/>PostgreSQL Database
    participant Storage as Cloudinary CDN &<br/>Cold Compliance Storage

    %% =========================================================================
    %% PHASE 1: SHIFT AUTHENTICATION & AUTOMATED CLOCK-IN
    %% =========================================================================
    Note over Receptionist, Owner: Phase 1: Shift Authentication & Auto-Attendance (All Staff Roles)
    Receptionist->>UI: Enters username & password, clicks "Sign In"
    activate UI
    UI->>+Gateway: POST /api/auth/callback/credentials
    Gateway->>+DB: SELECT * FROM "Staff" WHERE username = ? AND is_active = true
    DB-->>-Gateway: Staff record with password_hash & role
    Gateway->>Gateway: Verify Bcrypt salted hash (Self Message)

    alt [Invalid Credentials or Inactive Account]
        Gateway-->>UI: 401 Unauthorized ("Invalid credentials")
        UI-->>Receptionist: Toast: "Invalid username or password"
    else [Valid Credentials Authenticated]
        Gateway->>+DB: Check shift: SELECT * FROM "Attendance" WHERE staff_id = ? AND date = TODAY
        DB-->>-Gateway: null (No shift record for today)

        opt [Automated Shift Clock-In Triggered]
            Gateway->>+DB: INSERT INTO "Attendance" (staff_id, date, status='present', clock_in=now())
            DB-->>-Gateway: Attendance record created
            Gateway-)Manager: Push notification: "Staff member clocked in for shift" (Asynchronous Message)
        end

        Gateway->>Gateway: Issue stateless signed JWT session token (Self Message)
        Gateway-->>-UI: 200 OK (Set-Cookie: session-token)
        UI-->>Receptionist: Redirect to Role Portal (/receptionist)
    end
    deactivate UI

    %% =========================================================================
    %% PHASE 2: GUEST RESERVATION, ID UPLOAD & DYNAMIC RATE RESOLUTION
    %% =========================================================================
    Note over Guest, Receptionist: Phase 2: Guest Reservation, ID Verification & Dynamic Rate Resolution
    Guest->>Receptionist: Requests room reservation & presents physical ID / Passport
    activate Receptionist
    Receptionist->>UI: Selects "Available" Room 102 on Room Matrix Grid
    activate UI

    opt [Guest ID Scan Upload Required]
        Receptionist->>UI: Selects guest document scan (passport_scan.pdf)
        UI->>+Gateway: POST /api/upload (multipart/form-data)
        Gateway->>+Storage: Upload to Cloudinary folder "hotel_guest_documents"
        Storage-->>-Gateway: Return secure Cloudinary URL
        Gateway-->>-UI: 200 OK (id_document_url)
    end

    Receptionist->>UI: Selects stay dates (Check-In to Check-Out)
    UI->>+Gateway: GET /api/rates/resolve?room_type=Deluxe&dates=...
    Gateway->>+Services: calculateStayPricing(roomType, dates)
    Services->>+DB: SELECT * FROM "RoomRate" WHERE is_active = true
    DB-->>-Services: Active seasonal & holiday rate multipliers
    Services->>Services: Compute dynamic pricing tier (base rate x seasonal multiplier) (Self Message)
    Services-->>-Gateway: Itemized stay quote (Rate/night, subtotal, taxes)
    Gateway-->>-UI: Stay financial breakdown
    
    Receptionist->>UI: Collects advance deposit ($100) & clicks "Confirm Check-In"
    UI->>+Gateway: POST /api/bookings { guest_data, room_id: 102, dates, deposit, id_url }
    Gateway->>+DB: ACID Transaction: INSERT Guest, INSERT Booking, INSERT Payment, UPDATE Room to Occupied
    DB-->>-Gateway: Booking confirmed (booking_id)
    Gateway-->>-UI: 201 Created (Booking details)
    UI->>UI: Optimistically update Room Matrix (Room 102 -> Occupied) (Self Message)
    UI-->>Receptionist: Display confirmation & keycard prompt
    deactivate UI
    Receptionist-->>Guest: Hands over room keycard & booking welcome packet
    deactivate Receptionist

    %% =========================================================================
    %% PHASE 3: ROOM SERVICE ORDERING & KITCHEN KANBAN FULFILLMENT
    %% =========================================================================
    Note over Guest, Cooker: Phase 3: Room Service Dining Order, Kitchen Kanban & Stock Deduction
    Guest->>Receptionist: Calls front desk to place room service food order (2x Ribeye Steak)
    activate Receptionist
    Receptionist->>UI: Opens Room Service Tab for Room 102
    activate UI
    UI->>+Gateway: POST /api/kitchen/orders { booking_id, room_number: 102, items: [...] }
    Gateway->>+DB: Validate menu items: SELECT * FROM "MenuItem" WHERE is_available = true
    DB-->>-Gateway: Menu items confirmed available
    Gateway->>+DB: INSERT INTO "FoodOrder" (status='placed'), INSERT INTO "OrderItem"
    DB-->>-Gateway: FoodOrder persisted (order_id)
    Gateway-)Cooker: Real-time Kitchen KDS Alert: "New Order for Room 102" (Asynchronous Message)
    Gateway-->>-UI: 200 OK (Order queued)
    UI-->>Receptionist: Toast: "Food order transmitted to kitchen"
    deactivate UI
    deactivate Receptionist

    activate Cooker
    Cooker->>UI: Observes new order card in "New Orders" column on Kitchen KDS
    activate UI
    Cooker->>UI: Clicks "Start Preparing"
    UI->>+Gateway: PATCH /api/kitchen/orders/[id] { status: 'preparing' }
    Gateway->>+DB: UPDATE "FoodOrder" SET status = 'preparing'
    DB-->>-Gateway: Order status updated
    Gateway-->>-UI: 200 OK
    UI->>UI: Move card to "Preparing" Kanban column (Self Message)

    Cooker->>Cooker: Prepares culinary dishes on stove / grill (Self Message)

    Cooker->>UI: Clicks "Mark Served" (Dishes dispatched to room)
    UI->>+Gateway: PATCH /api/kitchen/orders/[id] { status: 'served' }
    Gateway->>+DB: ACID Transaction: UPDATE "FoodOrder" SET status = 'served'
    
    loop [For each ingredient in recipe]
        DB->>DB: UPDATE "Inventory" SET current_stock = current_stock - required_qty (Self Message)
    end
    DB-->>-Gateway: Order served & stock deducted

    opt [Ingredient stock drops below min_threshold]
        Gateway-)Manager: Low-Stock Alert: "Ribeye Steak inventory low (3 units left)" (Asynchronous Message)
    end

    Gateway-->>-UI: 200 OK (Served confirmed)
    UI->>UI: Move card to "Served" archive column (Self Message)
    deactivate UI
    deactivate Cooker

    %% =========================================================================
    %% PHASE 4: FOLIO SETTLEMENT, CHECKOUT & LOAD-BALANCED CLEANING
    %% =========================================================================
    Note over Guest, Cleaner: Phase 4: Folio Checkout Settlement & Load-Balanced Housekeeping Allocation
    Guest->>Receptionist: Approaches front desk to check out & settle bill
    activate Receptionist
    Receptionist->>UI: Clicks "Check Out" on Room 102 card
    activate UI
    UI->>+Gateway: GET /api/bookings/[id]/billing
    Gateway->>+DB: SQL SELECT: Stay nights, unpaid kitchen orders ($65), advance deposits ($100)
    DB-->>-Gateway: Ledger records
    Gateway-->>-UI: Itemized folio summary (Balance Due: $150)

    Receptionist->>UI: Selects Card payment, enters authorization ref #, clicks "Finalize Checkout"
    UI->>+Gateway: POST /api/bookings/[id]/checkout { payment_method: 'card', ref_no, amount: 150 }
    Gateway->>+Services: processCheckoutTransaction(checkoutPayload)
    Services->>Services: Compute financials: advancePaid, balanceDue, refundDue (Self Message)

    critical [PostgreSQL ACID Database Transaction]
        Services->>+DB: INSERT INTO "Bill" (room_charges, food_charges, total_amount, status='paid')
        DB-->>-Services: Bill record created (bill_id)

        alt [Excess Deposit Paid (refundDue > 0)]
            Services->>+DB: INSERT INTO "Payment" (refund_amount=refundDue, status='refunded')
            DB-->>-Services: Refund recorded
        else [Outstanding Balance (balanceDue >= 0)]
            Services->>+DB: INSERT INTO "Payment" (amount=balanceDue, status='paid', method='card')
            DB-->>-Services: Payment recorded
        end

        Services->>+DB: UPDATE "Booking" SET status = 'Checked_Out' WHERE id = booking_id
        DB-->>-Services: Booking updated
        Services->>+DB: UPDATE "Room" SET status = 'Dirty' WHERE room_id = '102'
        DB-->>-Services: Room marked Dirty

        %% Load-balanced cleaning allocation
        Services->>+DB: SELECT staff_id FROM "Staff" WHERE role = 'Cleaner' AND is_active = true
        DB-->>-Services: Active cleaners [Cleaner_A, Cleaner_B]

        loop [For each active housekeeper on shift]
            Services->>+DB: SELECT COUNT(*) FROM "CleaningTask" WHERE assigned_to = cleaner_id AND status IN ('assigned', 'in_progress')
            DB-->>-Services: Active task workload count (Cleaner_A: 1, Cleaner_B: 3)
        end

        Services->>Services: Select least-burdened housekeeper (Cleaner_A) (Self Message)
        Services->>+DB: INSERT INTO "CleaningTask" (room_id='102', assigned_to='Cleaner_A', status='assigned', priority=1)
        DB-->>-Services: CleaningTask created
    end

    par [Parallel Post-Checkout Async Tasks]
        Services->>+Services: generateInvoicePDF() via jsPDF (Compile branded invoice)
        Services-->>-Services: Return pdfBase64 Data URI (Self Message)
    and [Asynchronous Notification to Cleaner]
        Services-)Cleaner: Mobile Push Alert: "Assigned Room 102 Cleaning (Priority 1)" (Asynchronous Message)
    and [Authoritative 90-Day Regulatory Compliance Audit]
        Services->>+DB: INSERT INTO "ComplianceLog" (event='CHECKOUT_SETTLED', expires_at=now()+90 days)
        DB-->>-Services: Immutable compliance event persisted
    end

    Services-->>-Gateway: Checkout result (Bill, Payment, Cleaner_A, pdfBase64)
    Gateway-->>-UI: 200 OK { success: true, pdfBase64, bill, balanceDue }
    UI->>UI: Open PDF receipt print dialog & mark room card Dirty (Self Message)
    UI-->>Receptionist: Displays Checkout Completed dialog
    deactivate UI
    Receptionist-->>Guest: Hands over printed formal invoice receipt & bids farewell
    deactivate Receptionist

    %% =========================================================================
    %% PHASE 5: HOUSEKEEPING TURNAROUND WORKFLOW
    %% =========================================================================
    Note over Cleaner, Receptionist: Phase 5: Housekeeping Task Turnaround & Room Release
    activate Cleaner
    Cleaner->>UI: Cleaner opens Housekeeper Mobile Dashboard (/cleaner)
    activate UI
    UI-->>Cleaner: Displays assigned Room 102 (Priority 1)

    Cleaner->>UI: Arrives at Room 102, clicks "Start Cleaning"
    UI->>+Gateway: PATCH /api/cleaner/tasks/[id] { status: 'in_progress' }
    Gateway->>+DB: UPDATE "CleaningTask" SET status='in_progress'; UPDATE "Room" SET status='Cleaning_In_Progress'
    DB-->>-Gateway: Records updated
    Gateway-->>-UI: 200 OK
    UI->>UI: Update task badge to "In Progress" (Self Message)

    Cleaner->>Cleaner: Sanitizes room, changes linens, restocks toiletries (Self Message)

    Cleaner->>UI: Finishes room, clicks "Finish Cleaning"
    UI->>+Gateway: PATCH /api/cleaner/tasks/[id] { status: 'done' }
    Gateway->>+DB: UPDATE "CleaningTask" SET status='done'; UPDATE "Room" SET status='Cleaned'
    DB-->>-Gateway: Room marked Cleaned
    Gateway-)Receptionist: Push alert to Front Desk: "Room 102 is Cleaned & Ready" (Asynchronous Message)
    Gateway-->>-UI: 200 OK (Task closed)
    UI->>UI: Remove task from active queue (Self Message)
    deactivate UI
    deactivate Cleaner

    Receptionist->>UI: Room Matrix shifts Room 102 from Cleaning to Available / Cleaned
    activate UI
    UI-->>Receptionist: Room 102 is immediately available for next guest reservation!
    deactivate UI

    %% =========================================================================
    %% PHASE 6: MANAGER INVENTORY REPLENISHMENT & DYNAMIC RATES
    %% =========================================================================
    Note over Manager: Phase 6: Manager Operations, Supply Restock & Dynamic Rate Configuration
    activate Manager
    Manager->>UI: Accesses Operations Dashboard (/inventory, /rates)
    activate UI
    UI-->>Manager: Displays Low-Stock Alert banner (Ribeye Steak: 3 units left)

    Manager->>UI: Clicks "Restock Item", enters quantity = 50 & vendor details
    UI->>+Gateway: POST /api/inventory/restock { item_id, quantity: 50, supplier_id }
    Gateway->>+DB: INSERT INTO "RestockOrder"; UPDATE "Inventory" SET current_stock = current_stock + 50
    DB-->>-Gateway: Stock incremented
    Gateway-->>-UI: 200 OK (Inventory replenished)
    UI->>UI: Clear low-stock warning badge (Self Message)

    Manager->>UI: Navigates to /rates, configures "Weekend Peak Multiplier (+25%)"
    UI->>+Gateway: POST /api/rates { room_type: 'Deluxe', multiplier: 1.25, dates: [...] }
    Gateway->>+DB: INSERT INTO "RoomRate" (room_type, multiplier, is_active=true)
    DB-->>-Gateway: RoomRate modifier created
    Gateway-->>-UI: 201 Created
    UI-->>Manager: Confirmation: "Seasonal pricing modifier active"
    deactivate UI
    deactivate Manager

    %% =========================================================================
    %% PHASE 7: OWNER COMPLIANCE, LEGAL HOLD & CRYPTOGRAPHIC VERIFICATION
    %% =========================================================================
    Note over Owner: Phase 7: Owner Forensic Audit, 90-Day Regulatory Retention & Legal Hold
    activate Owner
    Owner->>UI: Navigates to restricted Forensic Compliance Center (/compliance)
    activate UI
    UI->>+Gateway: GET /compliance (with Owner session JWT)
    Gateway->>Gateway: Enforce Role in ['Owner', 'SystemAdmin'] (Self Message)
    Gateway->>+DB: Mandatory access log: INSERT INTO "ComplianceAccessAudit" (actor=Owner, path='/compliance')
    DB-->>-Gateway: Access logged
    Gateway-->>-UI: 200 OK (Render forensic audit UI)

    Owner->>UI: Filters audit logs (Action="CHECKOUT_SETTLED", Date Range)
    UI->>+Gateway: GET /api/compliance/events?action=CHECKOUT_SETTLED&...
    Gateway->>+DB: SELECT * FROM "ComplianceLog" WHERE action='CHECKOUT_SETTLED' ORDER BY created_at DESC
    DB-->>-Gateway: Forensic compliance events dataset
    Gateway-->>-UI: JSON event logs
    UI-->>Owner: Displays forensic logs with actor IP & data diffs

    opt [Regulatory Legal Preservation Investigation]
        Owner->>UI: Clicks "Establish Legal Preservation Hold"
        UI->>+Gateway: POST /api/compliance/holds { name: "Audit-Case-2026", criteria: {...} }
        Gateway->>+DB: INSERT INTO "ComplianceHold" (hold_id, reason, is_active=true, created_by=Owner)
        DB-->>-Gateway: Legal hold established (Immunity from 90-day automated purge)
        Gateway-->>-UI: 201 Created (Hold active badge displayed)
        UI-->>Owner: Confirmation: "Legal hold active. Data protected from auto-purge."
    end

    Owner->>UI: Clicks "Verify Cold Storage Cryptographic Integrity"
    UI->>+Gateway: POST /api/compliance/verify-archives
    Gateway->>+Storage: Read daily sealed .jsonl cold archives from storage/compliance/archives/
    Storage-->>-Gateway: Return daily JSONL archive stream & stored SHA-256 chain digests

    Gateway->>Gateway: Compute SHA-256 hash across JSONL records (Self Message)
    Gateway->>Gateway: Compare computed digest against immutable archive chain (Self Message)

    alt [Hash Mismatch Detected (Tampering Attempt)]
        Gateway-->>UI: 409 Conflict ("INTEGRITY VIOLATION: Archive hash corrupted")
        UI-->>Owner: Critical Security Alert: Archive Tampering Detected!
    else [Hash Validated Successfully]
        Gateway-->>-UI: 200 OK { verified: true, chainValid: true, algorithm: "SHA-256" }
        UI-->>Owner: Success: "All 90-day cold compliance archives verified authentic"
    end
    deactivate UI
    deactivate Owner
```

---

## 2. UML Sequence Diagram Elements Reference

| UML Element | Diagram Representation | Syntax Notation | Real-World System Mapping |
| :--- | :--- | :--- | :--- |
| **Actors** | Stick figures / human icons | `actor ActorName as Description` | 6 Roles: `Guest` (External), `Receptionist`, `Cooker`, `Cleaner`, `Manager`, `Owner` / `SystemAdmin` |
| **Participants** | Rectangular boxes at the top | `participant CompName as Label` | System tiers: `UI Portals`, `API Gateway & Middleware`, `Domain Services`, `Prisma & DB`, `Cloudinary & Cold Storage` |
| **Lifelines** | Vertical dashed lines | Generated beneath each Actor/Participant | Represents the chronological existence and state of each actor and component over time |
| **Activation Bars** | Vertical shaded rectangles | `activate Target` / `deactivate Target` (or `+` / `-`) | Depicts the exact execution interval when a participant is actively computing or processing a thread |
| **Synchronous Message** | Solid line with solid arrowhead | `Sender->>+Receiver: Request(...)` | Blocking operations: HTTP REST requests, NextAuth authentication, Prisma database queries, rate calculations |
| **Asynchronous Message** | Solid line with open arrowhead | `Sender-)Receiver: PushNotification(...)` | Non-blocking fire-and-forget dispatches: WebSocket alerts, KDS order alerts, Cleaner push notifications, low-stock alerts |
| **Return Message** | Dashed line with arrowhead | `Receiver-->>-Sender: ResponsePayload(...)` | Responses: HTTP status codes (200 OK, 201 Created, 401 Unauthorized), JSON query results, base64 PDF stream |
| **Self Message** | Reflexive loop on same lifeline | `Participant->>Participant: InternalStep(...)` | Internal validations: Bcrypt hash comparison, JWT signing, dynamic rate resolution, load-balancing math, SHA-256 hashing |
| **Alternative Fragment** | `alt ... else ... end` box | `alt [Condition]` ... `else [Other]` ... `end` | Branching logic: Valid vs. invalid login credentials; Excess deposit refund vs. balance payment; Archive hash valid vs. tampering detected |
| **Option Fragment** | `opt ... end` box | `opt [Condition]` ... `end` | Conditional execution: Automated shift clock-in on first login of day; Guest ID document scan upload; Legal preservation hold creation |
| **Loop Fragment** | `loop ... end` box | `loop [Iteration Condition]` ... `end` | Iterative execution: Cleaner load-balancing evaluation loop across all active housekeepers; Recipe ingredient inventory deduction |
| **Parallel Fragment** | `par ... and ... end` box | `par [Task A]` ... `and [Task B]` ... `end` | Concurrent asynchronous execution: Post-checkout PDF compilation, real-time push notification to cleaner, and 90-day compliance logging |
| **Critical Section** | `critical ... end` box | `critical [Transaction Scope]` ... `end` | Atomic database operations executed inside `prisma.$transaction`: Bill creation, Payment settlement, and Cleaner auto-assignment |
