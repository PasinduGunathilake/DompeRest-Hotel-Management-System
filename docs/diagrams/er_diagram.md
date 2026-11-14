# Grand Plaza Hotel Management System - Entity Relationship Diagram

This document contains the complete Entity Relationship (ER) specification for the **Grand Plaza Hotel Management System (HMS)**. All schemas, entities, data types, constraints, and cardinalities are strictly derived from the production PostgreSQL database schema defined via Prisma (`prisma/schema.prisma`), database migrations (`supabase/migrations`), application controllers, and service layers.

---

## 1. Master System ER Diagram

The following Mermaid.js diagram illustrates all 25 database entities, their primary and foreign keys, data types, and exact cardinality relationships.

```mermaid
erDiagram
    %% =========================================================================
    %% RELATIONSHIPS & CARDINALITIES
    %% =========================================================================

    %% Staff Relationships
    Staff ||--o{ PasswordResetToken : "has_tokens"
    Staff ||--o{ Attendance : "logs_attendance"
    Staff ||--o{ Payment : "processes_payments"
    Staff |o--o{ Guest : "verifies_guest"
    Staff |o--o{ CleaningTask : "assigned_task"
    Staff ||--o{ RoomRate : "creates_rate"
    Staff ||--o{ Notice : "posts_notice"
    Staff ||--o{ AuditLog : "triggers_audit"
    Staff |o--o{ Notification : "receives_alert"
    Staff ||--o{ StaffMessage : "sends_message"
    Staff |o--o{ StaffMessage : "receives_message"

    %% Room Relationships
    Room ||--o{ Booking : "allocated_booking"
    Room ||--o{ CleaningTask : "needs_cleaning"

    %% Guest & Booking Relationships
    Guest ||--o{ Booking : "makes_booking"
    Booking ||--o{ Bill : "generates_bill"
    Booking ||--o{ Payment : "settled_by_payment"
    Booking ||--o{ FoodOrder : "orders_food"

    %% Kitchen, Menu & Inventory (Many-to-Many via MenuItemIngredient)
    FoodOrder ||--|{ OrderItem : "contains_items"
    MenuItem ||--o{ OrderItem : "ordered_in"
    MenuItem ||--o{ MenuItemIngredient : "requires_ingredient"
    Inventory ||--o{ MenuItemIngredient : "ingredient_source"
    Supplier ||--o{ Inventory : "supplies_inventory"

    %% Compliance Subsystem (Many-to-Many via ComplianceHoldLog)
    ComplianceLog ||--o{ ComplianceHoldLog : "subject_to_hold"
    ComplianceHold ||--o{ ComplianceHoldLog : "applies_to_log"

    %% =========================================================================
    %% ENTITY DEFINITIONS
    %% =========================================================================

    Staff {
        string staff_id PK "Unique staff identifier"
        string username "Unique login handle"
        string password_hash "Bcrypt hash"
        Role role "System role enum"
        string first_name "First name"
        string last_name "Last name"
        datetime hire_date "Employment start date"
        string department "Department name"
        string contact_number "Phone number"
        string email "Unique corporate email"
        decimal salary "Monthly base salary"
        boolean is_active "Default true"
    }

    PasswordResetToken {
        string token_id PK "UUID"
        string staff_id FK "References Staff"
        string token_hash "Hashed reset secret"
        datetime expires_at "Token expiration timestamp"
        boolean used "Default false"
    }

    Attendance {
        string att_id PK "UUID"
        string staff_id FK "References Staff"
        datetime date "Work shift date"
        string status "Attendance status"
        datetime clock_in "Clock in timestamp"
        datetime clock_out "Clock out timestamp"
    }

    Room {
        string room_id PK "UUID"
        string room_number "Unique room door number"
        string room_type "Room category"
        int floor "Floor level number"
        RoomStatus status "Operational status enum"
        StringArray amenities "Perks list"
    }

    RoomRate {
        string rate_id PK "UUID"
        string room_type "Target room category"
        string rate_name "Rate title"
        decimal price "Nightly price"
        datetime start_date "Seasonal start date"
        datetime end_date "Seasonal end date"
        boolean is_active "Default true"
        string created_by FK "References Staff"
        datetime created_at "Creation timestamp"
    }

    Guest {
        string guest_id PK "UUID"
        string name "Full guest name"
        string phone "Contact phone number"
        string email "Contact email"
        string address "Residential address"
        string id_type "Official document type"
        string id_number "Government document ID"
        string id_doc_url "Cloud storage document URL"
        boolean id_verified "Default false"
        string verified_by FK "References Staff"
    }

    Booking {
        string booking_id PK "UUID"
        string guest_id FK "References Guest"
        string room_id FK "References Room"
        datetime check_in "Scheduled check in"
        datetime check_out "Scheduled check out"
        BookingStatus status "Reservation status enum"
        datetime created_at "Reservation creation timestamp"
    }

    Bill {
        string bill_id PK "UUID"
        string booking_id FK "References Booking"
        decimal room_charges "Room charges total"
        decimal food_charges "Food charges total"
        decimal other_charges "Miscellaneous charges total"
        decimal discount "Applied discount"
        decimal tax "Calculated tax"
        decimal total_amount "Grand total payable"
        string status "Folio billing status"
        datetime generated_at "Generation timestamp"
        datetime finalized_at "Finalized settlement timestamp"
    }

    Payment {
        string payment_id PK "UUID"
        string booking_id FK "References Booking"
        decimal amount "Transaction amount"
        PaymentMethod method "Payment channel enum"
        string reference_no "Transaction reference number"
        PaymentStatus status "Payment status enum"
        decimal refund_amount "Refund amount"
        string refund_reason "Refund explanation"
        string processed_by FK "References Staff"
        datetime paid_at "Payment processing timestamp"
        datetime updated_at "Update timestamp"
    }

    FoodOrder {
        string order_id PK "UUID"
        string booking_id FK "References Booking"
        decimal total "Order total"
        FoodStatus status "Kitchen order status enum"
        string dietary_notes "Dietary notes"
        datetime placed_at "Order placement timestamp"
    }

    MenuItem {
        string item_id PK "UUID"
        string name "Dish name"
        string category "Menu category"
        decimal price "Listing price"
        boolean available "Availability switch"
    }

    OrderItem {
        string order_item_id PK "UUID"
        string order_id FK "References FoodOrder"
        string item_id FK "References MenuItem"
        int quantity "Ordered quantity"
        decimal price "Captured unit price"
        string dietary_notes "Item cooking notes"
    }

    MenuItemIngredient {
        string id PK "UUID"
        string item_id FK "References MenuItem"
        string inventory_id FK "References Inventory"
        decimal quantity_req "Portion consumed per serving"
    }

    Inventory {
        string item_id PK "UUID"
        string name "Stock item name"
        int stock_qty "Current stock quantity"
        int reorder_level "Low stock alert threshold"
        string supplier_id FK "References Supplier"
    }

    Supplier {
        string supplier_id PK "UUID"
        string name "Vendor business name"
        string contact "Contact information"
    }

    CleaningTask {
        string task_id PK "UUID"
        string room_id FK "References Room"
        string assigned_to FK "References Staff"
        TaskStatus status "Task progression status enum"
        int priority "Urgency priority level"
        string notes "Special cleaning notes"
        datetime assigned_at "Assignment timestamp"
        datetime started_at "Work start timestamp"
        datetime completed_at "Completion timestamp"
        datetime created_at "Task creation timestamp"
    }

    Notice {
        string notice_id PK "UUID"
        string title "Notice title"
        string body "Notice body content"
        string created_by FK "References Staff"
        datetime created_at "Publication timestamp"
    }

    StaffMessage {
        string message_id PK "UUID"
        string sender_id FK "References Staff"
        string recipient_id FK "References Staff"
        string department "Target department"
        string content "Message body text"
        boolean is_urgent "Urgent priority flag"
        datetime created_at "Sent timestamp"
    }

    Notification {
        string notif_id PK "UUID"
        string recipient FK "References Staff"
        string role_target "Target role enum name"
        string type "Notification category code"
        string title "Notification header"
        string message "Notification message body"
        boolean is_read "Read status flag"
        string link "Navigation redirect URL"
        datetime created_at "Dispatch timestamp"
    }

    AuditLog {
        string log_id PK "UUID"
        string staff_id FK "References Staff"
        string action "Action identifier"
        string target_type "Impacted table name"
        string target_id "Impacted entity ID"
        json old_value "State before mutation"
        json new_value "State after mutation"
        string ip_address "Client IP address"
        datetime created_at "Timestamp of action"
    }

    ComplianceLog {
        string id PK "UUID"
        datetime event_time_utc "UTC time of event"
        datetime ingested_time_utc "UTC time of ingestion"
        string event_type "Event identifier"
        ComplianceSeverity severity "Severity enum"
        string actor_user_id "Actor user ID"
        string actor_role "Actor role"
        string target_type "Target entity type"
        string target_id "Target entity ID"
        string action "Audited operation"
        string outcome "Operation outcome"
        string source_ip "Client IP address"
        string user_agent "Client user agent"
        string request_id "Request trace ID"
        string session_id_hash "Hashed session token"
        json before_value "State before change"
        json after_value "State after change"
        string reason "Administrative reason"
        json metadata "Contextual metadata"
        int schema_version "Schema version"
        datetime expires_at "Retention cutoff timestamp"
    }

    ComplianceHold {
        string hold_id PK "UUID"
        string name "Legal hold title"
        string reason "Legal hold reason"
        json scope_filter "Target filter rules"
        string created_by "Owner staff ID"
        datetime created_at "Hold establishment timestamp"
        ComplianceHoldStatus status "Hold status enum"
        datetime released_at "Release timestamp"
        string released_by "Releasing owner staff ID"
        string release_reason "Release reason"
    }

    ComplianceHoldLog {
        string id PK "UUID"
        string log_id FK "References ComplianceLog"
        string hold_id FK "References ComplianceHold"
        datetime linked_at "Hold attachment timestamp"
    }

    ComplianceDailyArchive {
        string archive_id PK "UUID"
        datetime partition_date "Partition date"
        string file_name "Archive filename"
        string sha256_hash "SHA256 seal hash"
        string prev_sha256_hash "Previous archive hash link"
        int event_count "Event count"
        datetime first_event_utc "Earliest event timestamp"
        datetime last_event_utc "Latest event timestamp"
        int size_bytes "Uncompressed byte size"
        ArchiveStatus status "Verification status enum"
        datetime verified_at "Verification timestamp"
        datetime created_at "Creation timestamp"
    }

    ComplianceAccessAudit {
        string id PK "UUID"
        datetime timestamp_utc "Access timestamp"
        string actor_user_id "Staff ID"
        string actor_role "Staff role"
        string action "Audited portal action"
        json query_params "Search query parameters"
        string resource_id "Accessed record ID"
        string reason "Access justification"
        string source_ip "Client IP address"
        string user_agent "Client user agent"
        string status "Access status"
        json details "Diagnostic details"
    }
```

---

## 2. Subsystem Domain Diagrams

For focused analysis and architectural review, the data layer is divided into five logical subsystems:

###    

```mermaid
erDiagram
    Staff ||--o{ PasswordResetToken : "has"
    Staff ||--o{ Attendance : "logs"
    Staff ||--o{ Notice : "authors"
    Staff ||--o{ StaffMessage : "sends"
    Staff |o--o{ StaffMessage : "receives"
    Staff |o--o{ Notification : "target_of"
    Staff ||--o{ AuditLog : "initiator_of"

    Staff {
        string staff_id PK
        string username "Unique"
        string password_hash
        Role role
        string first_name
        string last_name
        datetime hire_date
        string department
        string contact_number
        string email "Unique"
        decimal salary
        boolean is_active
    }

    PasswordResetToken {
        string token_id PK
        string staff_id FK
        string token_hash
        datetime expires_at
        boolean used
    }

    Attendance {
        string att_id PK
        string staff_id FK
        datetime date
        string status
        datetime clock_in
        datetime clock_out
    }

    StaffMessage {
        string message_id PK
        string sender_id FK
        string recipient_id FK
        string department
        string content
        boolean is_urgent
        datetime created_at
    }

    Notice {
        string notice_id PK
        string title
        string body
        string created_by FK
        datetime created_at
    }

    Notification {
        string notif_id PK
        string recipient FK
        string role_target
        string type
        string title
        string message
        boolean is_read
        string link
        datetime created_at
    }

    AuditLog {
        string log_id PK
        string staff_id FK
        string action
        string target_type
        string target_id
        json old_value
        json new_value
        string ip_address
        datetime created_at
    }
```

---

### B. Front Desk, Rooms, Guests & Reservations

```mermaid
erDiagram
    Staff |o--o{ Guest : "verifies_identity"
    Staff ||--o{ RoomRate : "creates"
    Guest ||--o{ Booking : "makes"
    Room ||--o{ Booking : "booked_in"

    Room {
        string room_id PK
        string room_number "Unique"
        string room_type
        int floor
        RoomStatus status
        StringArray amenities
    }

    RoomRate {
        string rate_id PK
        string room_type
        string rate_name
        decimal price
        datetime start_date
        datetime end_date
        boolean is_active
        string created_by FK
        datetime created_at
    }

    Guest {
        string guest_id PK
        string name
        string phone
        string email
        string address
        string id_type
        string id_number
        string id_doc_url
        boolean id_verified
        string verified_by FK
    }

    Booking {
        string booking_id PK
        string guest_id FK
        string room_id FK
        datetime check_in
        datetime check_out
        BookingStatus status
        datetime created_at
    }
```

---

### C. Folio Billing, Invoicing & Payments

```mermaid
erDiagram
    Booking ||--o{ Bill : "invoiced_under"
    Booking ||--o{ Payment : "settled_via"
    Staff ||--o{ Payment : "received_by"

    Booking {
        string booking_id PK
        string guest_id FK
        string room_id FK
        BookingStatus status
    }

    Bill {
        string bill_id PK
        string booking_id FK
        decimal room_charges
        decimal food_charges
        decimal other_charges
        decimal discount
        decimal tax
        decimal total_amount
        string status
        datetime generated_at
        datetime finalized_at
    }

    Payment {
        string payment_id PK
        string booking_id FK
        decimal amount
        PaymentMethod method
        string reference_no
        PaymentStatus status
        decimal refund_amount
        string refund_reason
        string processed_by FK
        datetime paid_at
        datetime updated_at
    }
```

---

### D. Kitchen, Menu, Orders & Inventory Supply Chain

```mermaid
erDiagram
    Booking ||--o{ FoodOrder : "places"
    FoodOrder ||--|{ OrderItem : "contains"
    MenuItem ||--o{ OrderItem : "specifies"
    MenuItem ||--o{ MenuItemIngredient : "composed_of"
    Inventory ||--o{ MenuItemIngredient : "ingredient_source"
    Supplier ||--o{ Inventory : "procured_from"

    FoodOrder {
        string order_id PK
        string booking_id FK
        decimal total
        FoodStatus status
        string dietary_notes
        datetime placed_at
    }

    OrderItem {
        string order_item_id PK
        string order_id FK
        string item_id FK
        int quantity
        decimal price
        string dietary_notes
    }

    MenuItem {
        string item_id PK
        string name
        string category
        decimal price
        boolean available
    }

    MenuItemIngredient {
        string id PK
        string item_id FK
        string inventory_id FK
        decimal quantity_req
    }

    Inventory {
        string item_id PK
        string name
        int stock_qty
        int reorder_level
        string supplier_id FK
    }

    Supplier {
        string supplier_id PK
        string name
        string contact
    }
```

---

### E. Housekeeping & Facility Operations

```mermaid
erDiagram
    Room ||--o{ CleaningTask : "requires_cleaning"
    Staff |o--o{ CleaningTask : "performed_by"

    Room {
        string room_id PK
        string room_number "Unique"
        string room_type
        int floor
        RoomStatus status
    }

    CleaningTask {
        string task_id PK
        string room_id FK
        string assigned_to FK
        TaskStatus status
        int priority
        string notes
        datetime assigned_at
        datetime started_at
        datetime completed_at
        datetime created_at
    }
```

---

### F. 90-Day Regulatory Compliance, Legal Holds & Daily Archiving

```mermaid
erDiagram
    ComplianceLog ||--o{ ComplianceHoldLog : "retained_by"
    ComplianceHold ||--o{ ComplianceHoldLog : "protects"

    ComplianceLog {
        string id PK
        datetime event_time_utc
        datetime ingested_time_utc
        string event_type
        ComplianceSeverity severity
        string actor_user_id
        string actor_role
        string target_type
        string target_id
        string action
        string outcome
        string source_ip
        string user_agent
        string request_id
        string session_id_hash
        json before_value
        json after_value
        string reason
        json metadata
        int schema_version
        datetime expires_at
    }

    ComplianceHold {
        string hold_id PK
        string name
        string reason
        json scope_filter
        string created_by
        datetime created_at
        ComplianceHoldStatus status
        datetime released_at
        string released_by
        string release_reason
    }

    ComplianceHoldLog {
        string id PK
        string log_id FK
        string hold_id FK
        datetime linked_at
    }

    ComplianceDailyArchive {
        string archive_id PK
        datetime partition_date "Unique Date"
        string file_name
        string sha256_hash
        string prev_sha256_hash
        int event_count
        datetime first_event_utc
        datetime last_event_utc
        int size_bytes
        ArchiveStatus status
        datetime verified_at
        datetime created_at
    }

    ComplianceAccessAudit {
        string id PK
        datetime timestamp_utc
        string actor_user_id
        string actor_role
        string action
        json query_params
        string resource_id
        string reason
        string source_ip
        string user_agent
        string status
        json details
    }
```

---

## 3. Database Enumerations

| Enum Name | Defined Values | Application Domain |
| :--- | :--- | :--- |
| `Role` | `SystemAdmin`, `Owner`, `Manager`, `Receptionist`, `Cooker`, `Cleaner` | Role-Based Access Control (RBAC) & NextAuth session authorization |
| `RoomStatus` | `Available`, `Occupied`, `Dirty`, `Cleaning_In_Progress`, `Cleaned` | Real-time Room lifecycle and housekeeping orchestration |
| `BookingStatus` | `Reserved`, `Checked_In`, `Checked_Out`, `Cancelled` | Guest stay reservation lifecycle |
| `PaymentMethod` | `cash`, `card`, `qr`, `transfer` | Front-desk POS and bank settlement channels |
| `PaymentStatus` | `paid`, `partial`, `refunded`, `pending` | Folio billing payment states |
| `TaskStatus` | `pending`, `assigned`, `in_progress`, `done` | Housekeeping cleaning task progression |
| `FoodStatus` | `placed`, `preparing`, `served`, `cancelled` | Kitchen KDS (Kitchen Display System) workflow |
| `ComplianceSeverity` | `INFO`, `WARN`, `ERROR`, `CRITICAL` | Security and audit logging classification |
| `ComplianceHoldStatus` | `ACTIVE`, `RELEASED` | Legal preservation hold states |
| `ArchiveStatus` | `SEALED`, `VERIFIED`, `TAMPERED` | Cryptographic SHA-256 chain verification states |

---

## 4. Comprehensive Data Dictionary & Constraints

### 4.1 `Staff`
* **Table:** `public.Staff`
* **Description:** Hotel employees, credential stores, departments, roles, and administrative flags.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `staff_id` | `String` | `@id` | Primary Key (Manual ID e.g. `STF-001` or generated) |
| `username` | `String` | `@unique` | Case-sensitive unique login handle |
| `password_hash` | `String` | | Salted Bcrypt password hash |
| `role` | `Role` (Enum) | | User system authorization role |
| `first_name` | `String` | | Staff member given name |
| `last_name` | `String` | | Staff member surname |
| `hire_date` | `DateTime` | `@default(now())` | Onboarding / employment start date |
| `department` | `String` | | Department (Front Desk, Housekeeping, Kitchen, Management) |
| `contact_number`| `String` | | Primary contact phone number |
| `email` | `String` | `@unique` | Corporate contact email address |
| `salary` | `Decimal(10,2)` | | Monthly basic salary compensation |
| `is_active` | `Boolean` | `@default(true)` | Active employment flag (soft deactivation) |

---

### 4.2 `PasswordResetToken`
* **Table:** `public.PasswordResetToken`
* **Description:** Time-bound tokens for staff account credential recovery.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `token_id` | `String` | `@id @default(uuid())` | Primary Key |
| `staff_id` | `String` | `@relation(fields: [staff_id], references: [staff_id], onDelete: Cascade)` | Foreign Key referencing `Staff.staff_id` |
| `token_hash` | `String` | | Cryptographic hash of issued one-time token |
| `expires_at` | `DateTime` | | Expiration timestamp |
| `used` | `Boolean` | `@default(false)` | Flag indicating if token was consumed |

* **Indexes:** `@@index([staff_id])`

---

### 4.3 `Attendance`
* **Table:** `public.Attendance`
* **Description:** Daily shift clock-in and clock-out audit trail for staff.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `att_id` | `String` | `@id @default(uuid())` | Primary Key |
| `staff_id` | `String` | `@relation(fields: [staff_id], references: [staff_id], onDelete: Cascade)` | Foreign Key referencing `Staff.staff_id` |
| `date` | `DateTime` | `@db.Date` | Work shift calendar date |
| `status` | `String` | | Attendance state (`present`, `absent`, `late`) |
| `clock_in` | `DateTime` | `@default(now())` | Shift clock-in timestamp |
| `clock_out` | `DateTime?` | `Nullable` | Shift clock-out timestamp |

* **Indexes:** `@@index([staff_id])`, `@@index([date])`

---

### 4.4 `Room`
* **Table:** `public.Room`
* **Description:** Physical guest accommodation inventory.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `room_id` | `String` | `@id @default(uuid())` | Primary Key |
| `room_number` | `String` | `@unique` | Room door number (e.g. `101`, `204`) |
| `room_type` | `String` | | Room type tier (Standard, Deluxe, Suite) |
| `floor` | `Int` | | Floor level |
| `status` | `RoomStatus` (Enum)| `@default(Available)` | Operational room state |
| `amenities` | `String[]` | | Array of room features (WiFi, AC, Balcony) |

* **Indexes:** `@@index([status])`, `@@index([room_type])`

---

### 4.5 `RoomRate`
* **Table:** `public.RoomRate`
* **Description:** Base and seasonal dynamic pricing configured by management.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `rate_id` | `String` | `@id @default(uuid())` | Primary Key |
| `room_type` | `String` | | Category of room this rate applies to |
| `rate_name` | `String` | | Name identifier (e.g. Standard Winter Rate) |
| `price` | `Decimal(10,2)` | | Nightly room rate |
| `start_date` | `DateTime?` | `@db.Date Nullable` | Effective seasonal start date |
| `end_date` | `DateTime?` | `@db.Date Nullable` | Effective seasonal end date |
| `is_active` | `Boolean` | `@default(true)` | Active pricing switch |
| `created_by` | `String` | `@relation(fields: [created_by], references: [staff_id])` | Foreign Key referencing `Staff.staff_id` |
| `created_at` | `DateTime` | `@default(now())` | Rate creation timestamp |

* **Indexes:** `@@index([room_type])`, `@@index([is_active])`, `@@index([created_by])`

---

### 4.6 `Guest`
* **Table:** `public.Guest`
* **Description:** Guest customer master records and identity documents.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `guest_id` | `String` | `@id @default(uuid())` | Primary Key |
| `name` | `String` | | Full name of the guest |
| `phone` | `String` | | Primary contact phone number |
| `email` | `String?` | `Nullable` | Contact email address |
| `address` | `String?` | `Nullable` | Residential or billing address |
| `id_type` | `String?` | `Nullable` | National ID, Passport, Driver's License |
| `id_number` | `String?` | `Nullable` | Government document number |
| `id_doc_url` | `String?` | `Nullable` | Cloud storage private document link |
| `id_verified` | `Boolean` | `@default(false)` | Verified status flag |
| `verified_by` | `String?` | `@relation("VerifiedBy", fields: [verified_by], references: [staff_id])` | Foreign Key referencing verifying `Staff.staff_id` |

* **Indexes:** `@@index([phone])`, `@@index([email])`, `@@index([verified_by])`

---

### 4.7 `Booking`
* **Table:** `public.Booking`
* **Description:** Reservation records binding a Guest to a Room across dates.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `booking_id` | `String` | `@id @default(uuid())` | Primary Key |
| `guest_id` | `String` | `@relation(fields: [guest_id], references: [guest_id])` | Foreign Key referencing `Guest.guest_id` |
| `room_id` | `String` | `@relation(fields: [room_id], references: [room_id])` | Foreign Key referencing `Room.room_id` |
| `check_in` | `DateTime` | | Scheduled check-in date/time |
| `check_out` | `DateTime` | | Scheduled check-out date/time |
| `status` | `BookingStatus`| `@default(Reserved)` | Reservation progression status |
| `created_at` | `DateTime` | `@default(now())` | Record creation timestamp |

* **Indexes:** `@@index([guest_id])`, `@@index([room_id])`, `@@index([status])`, `@@index([check_in])`, `@@index([check_out])`, `@@index([created_at])`

---

### 4.8 `Bill`
* **Table:** `public.Bill`
* **Description:** Consolidated financial billing folios for guest bookings.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `bill_id` | `String` | `@id @default(uuid())` | Primary Key |
| `booking_id` | `String` | `@relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)` | Foreign Key referencing `Booking.booking_id` |
| `room_charges` | `Decimal(10,2)` | `@default(0)` | Cumulative room stay charges |
| `food_charges` | `Decimal(10,2)` | `@default(0)` | Cumulative kitchen orders charges |
| `other_charges`| `Decimal(10,2)` | `@default(0)` | Miscellaneous service charges |
| `discount` | `Decimal(10,2)` | `@default(0)` | Applied promotional or discretionary discount |
| `tax` | `Decimal(10,2)` | `@default(0)` | Calculated tax surcharge |
| `total_amount` | `Decimal(10,2)` | | Final grand total payable |
| `status` | `String` | `@default("open")` | Folio status: `open`, `finalized`, `paid` |
| `generated_at` | `DateTime` | `@default(now())` | Initial bill generation timestamp |
| `finalized_at` | `DateTime?` | `Nullable` | Checkout settlement timestamp |

* **Indexes:** `@@index([booking_id])`, `@@index([status])`, `@@index([generated_at])`

---

### 4.9 `Payment`
* **Table:** `public.Payment`
* **Description:** Advance deposits, checkout settlements, and refund transactions.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `payment_id` | `String` | `@id @default(uuid())` | Primary Key |
| `booking_id` | `String` | `@relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)` | Foreign Key referencing `Booking.booking_id` |
| `amount` | `Decimal(10,2)` | | Paid transaction value |
| `method` | `PaymentMethod`| | Payment gateway / channel |
| `reference_no` | `String?` | `Nullable` | Cheque, card authorization or bank ref |
| `status` | `PaymentStatus`| `@default(paid)` | Status: `paid`, `partial`, `refunded`, `pending` |
| `refund_amount`| `Decimal(10,2)` | `@default(0)` | Portioned or full refund sum |
| `refund_reason`| `String?` | `Nullable` | Reason for processing refund |
| `processed_by` | `String` | `@relation(fields: [processed_by], references: [staff_id])` | Foreign Key referencing cashier `Staff.staff_id` |
| `paid_at` | `DateTime` | `@default(now())` | Payment timestamp |
| `updated_at` | `DateTime` | `@default(now())` | Record modification timestamp |

* **Indexes:** `@@index([booking_id])`, `@@index([processed_by])`, `@@index([status])`, `@@index([paid_at])`

---

### 4.10 `FoodOrder`
* **Table:** `public.FoodOrder`
* **Description:** Restaurant and room service dining orders attached to a stay.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `order_id` | `String` | `@id @default(uuid())` | Primary Key |
| `booking_id` | `String` | `@relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)` | Foreign Key referencing `Booking.booking_id` |
| `total` | `Decimal(10,2)` | | Aggregated monetary order total |
| `status` | `FoodStatus`| `@default(placed)` | Status: `placed`, `preparing`, `served`, `cancelled` |
| `dietary_notes` | `String?` | `Nullable` | Special cooking notes, allergies, or room delivery info |
| `placed_at` | `DateTime` | `@default(now())` | Timestamp order was entered |

* **Indexes:** `@@index([booking_id])`, `@@index([status])`, `@@index([placed_at])`

---

### 4.11 `MenuItem`
* **Table:** `public.MenuItem`
* **Description:** Food and drink offerings presented on hotel menus.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `item_id` | `String` | `@id @default(uuid())` | Primary Key |
| `name` | `String` | | Item name |
| `category` | `String` | | Menu category (Breakfast, Lunch, Drinks) |
| `price` | `Decimal(10,2)` | | Selling price |
| `available` | `Boolean` | `@default(true)` | Kitchen availability toggle |

* **Indexes:** `@@index([category])`, `@@index([available])`

---

### 4.12 `OrderItem`
* **Table:** `public.OrderItem`
* **Description:** Line items within a food order capturing unit price snapshots.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `order_item_id`| `String` | `@id @default(uuid())` | Primary Key |
| `order_id` | `String` | `@relation(fields: [order_id], references: [order_id], onDelete: Cascade)` | Foreign Key referencing `FoodOrder.order_id` |
| `item_id` | `String` | `@relation(fields: [item_id], references: [item_id])` | Foreign Key referencing `MenuItem.item_id` |
| `quantity` | `Int` | | Number of portions ordered |
| `price` | `Decimal(10,2)` | | Snapshot of unit price at purchase moment |
| `dietary_notes` | `String?` | `Nullable` | Custom item instructions (e.g. no onions) |

* **Indexes:** `@@index([order_id])`, `@@index([item_id])`

---

### 4.13 `MenuItemIngredient` (Junction Entity: Many-to-Many)
* **Table:** `public.MenuItemIngredient`
* **Description:** Connects Menu Items to raw Inventory ingredients with consumption portions.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(uuid())` | Primary Key |
| `item_id` | `String` | `@relation(fields: [item_id], references: [item_id], onDelete: Cascade)` | Foreign Key referencing `MenuItem.item_id` |
| `inventory_id` | `String` | `@relation(fields: [inventory_id], references: [item_id], onDelete: Cascade)` | Foreign Key referencing `Inventory.item_id` |
| `quantity_req` | `Decimal(10,3)` | | Amount deducted from stock per dish prepared |

* **Unique Constraints:** `@@unique([item_id, inventory_id])`
* **Indexes:** `@@index([item_id])`, `@@index([inventory_id])`

---

### 4.14 `CleaningTask`
* **Table:** `public.CleaningTask`
* **Description:** Housekeeping cleaning assignments linked to rooms and cleaners.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `task_id` | `String` | `@id @default(uuid())` | Primary Key |
| `room_id` | `String` | `@relation(fields: [room_id], references: [room_id])` | Foreign Key referencing `Room.room_id` |
| `assigned_to` | `String?` | `@relation("AssignedTo", fields: [assigned_to], references: [staff_id])` | Foreign Key referencing cleaner `Staff.staff_id` (Nullable) |
| `status` | `TaskStatus`| `@default(pending)` | Status: `pending`, `assigned`, `in_progress`, `done` |
| `priority` | `Int` | `@default(1)` | Urgency scale (1 = standard, higher = priority) |
| `notes` | `String?` | `Nullable` | Inspection notes or urgent requests |
| `assigned_at` | `DateTime?` | `Nullable` | Timestamp assigned |
| `started_at` | `DateTime?` | `Nullable` | Timestamp cleaner initiated work |
| `completed_at` | `DateTime?` | `Nullable` | Timestamp finished and verified |
| `created_at` | `DateTime` | `@default(now())` | Task creation timestamp |

* **Indexes:** `@@index([room_id])`, `@@index([assigned_to])`, `@@index([status])`, `@@index([created_at])`

---

### 4.15 `Inventory`
* **Table:** `public.Inventory`
* **Description:** Stock room items, cooking ingredients, linens, and supplies.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `item_id` | `String` | `@id @default(uuid())` | Primary Key |
| `name` | `String` | | Supply or ingredient name |
| `stock_qty` | `Int` | | Current on-hand quantity |
| `reorder_level` | `Int` | | Automated low-stock warning threshold |
| `supplier_id` | `String` | `@relation(fields: [supplier_id], references: [supplier_id])` | Foreign Key referencing `Supplier.supplier_id` |

* **Indexes:** `@@index([supplier_id])`

---

### 4.16 `Supplier`
* **Table:** `public.Supplier`
* **Description:** Third-party product vendors and supply contractors.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `supplier_id` | `String` | `@id @default(uuid())` | Primary Key |
| `name` | `String` | | Company / Vendor title |
| `contact` | `String` | | Telephone, address, or billing details |

---

### 4.17 `Notice`
* **Table:** `public.Notice`
* **Description:** Bulletin board announcements visible to staff.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `notice_id` | `String` | `@id @default(uuid())` | Primary Key |
| `title` | `String` | | Bulletin title |
| `body` | `String` | | Announcement body text |
| `created_by` | `String` | `@relation(fields: [created_by], references: [staff_id])` | Foreign Key referencing publishing `Staff.staff_id` |
| `created_at` | `DateTime` | `@default(now())` | Posting timestamp |

* **Indexes:** `@@index([created_by])`, `@@index([created_at])`

---

### 4.18 `StaffMessage`
* **Table:** `public.StaffMessage`
* **Description:** Internal staff-to-staff direct messages and department broadcasts.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `message_id` | `String` | `@id @default(uuid())` | Primary Key |
| `sender_id` | `String` | `@relation("SentStaffMessages", fields: [sender_id], references: [staff_id], onDelete: Cascade)` | Foreign Key referencing sender `Staff.staff_id` |
| `recipient_id`| `String?` | `@relation("ReceivedStaffMessages", fields: [recipient_id], references: [staff_id], onDelete: Cascade)` | Foreign Key referencing direct recipient `Staff.staff_id` (Nullable) |
| `department` | `String?` | `Nullable` | Department group target: `ALL`, `KITCHEN`, `HOUSEKEEPING`, `FRONT_DESK`, `MANAGEMENT` |
| `content` | `String` | `@db.Text` | Rich text / message content |
| `is_urgent` | `Boolean` | `@default(false)` | Priority flag |
| `created_at` | `DateTime` | `@default(now())` | Message dispatch timestamp |

* **Indexes:** `@@index([sender_id])`, `@@index([recipient_id])`, `@@index([department])`, `@@index([is_urgent])`, `@@index([created_at])`

---

### 4.19 `Notification`
* **Table:** `public.Notification`
* **Description:** Targeted push and in-app system alerts dispatched to staff.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `notif_id` | `String` | `@id @default(uuid())` | Primary Key |
| `recipient` | `String?` | `@relation(fields: [recipient], references: [staff_id])` | Foreign Key referencing recipient `Staff.staff_id` (Nullable for broadcast) |
| `role_target` | `String?` | `Nullable` | Role group filter (e.g. `Cleaner`, `Cooker`) |
| `type` | `String` | | Alert classification code |
| `title` | `String` | | Notification title |
| `message` | `String` | | Alert message body |
| `is_read` | `Boolean` | `@default(false)` | Read status flag |
| `link` | `String?` | `Nullable` | Deep link URL to trigger UI navigation |
| `created_at` | `DateTime` | `@default(now())` | Dispatch timestamp |

* **Indexes:** `@@index([recipient])`, `@@index([role_target])`, `@@index([created_at])`

---

### 4.20 `AuditLog`
* **Table:** `public.AuditLog`
* **Description:** General operational audit logs recording staff changes across tables.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `log_id` | `String` | `@id @default(uuid())` | Primary Key |
| `staff_id` | `String` | `@relation(fields: [staff_id], references: [staff_id])` | Foreign Key referencing actor `Staff.staff_id` |
| `action` | `String` | | Operation tag (e.g. `UPDATE_GUEST`, `CHECK_IN`) |
| `target_type` | `String?` | `Nullable` | Name of modified table |
| `target_id` | `String?` | `Nullable` | Primary key of modified row |
| `old_value` | `Json?` | `Nullable` | JSON state snapshot prior to mutation |
| `new_value` | `Json?` | `Nullable` | JSON state snapshot after mutation |
| `ip_address` | `String?` | `Nullable` | IP address of request |
| `created_at` | `DateTime` | `@default(now())` | Timestamp of action |

* **Indexes:** `@@index([staff_id])`, `@@index([action])`, `@@index([created_at])`

---

### 4.21 `ComplianceLog`
* **Table:** `public.ComplianceLog`
* **Description:** Immutable 90-day compliance ledger recording sensitive operations.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(uuid())` | Primary Key |
| `event_time_utc` | `DateTime` | `@default(now())` | UTC time the real-world event occurred |
| `ingested_time_utc`| `DateTime`| `@default(now())` | UTC time event was persisted |
| `event_type` | `String` | | Standard event category code |
| `severity` | `ComplianceSeverity`| `@default(INFO)` | Severity classification |
| `actor_user_id`| `String?` | `Nullable` | Actor identifier (Staff ID, system) |
| `actor_role` | `String?` | `Nullable` | Actor authorization role |
| `target_type` | `String?` | `Nullable` | Targeted entity domain |
| `target_id` | `String?` | `Nullable` | Targeted entity ID |
| `action` | `String` | | Specific operation performed |
| `outcome` | `String` | | Result: `success`, `failure`, `denied` |
| `source_ip` | `String?` | `Nullable` | Client remote IP address |
| `user_agent` | `String?` | `Nullable` | Client HTTP User-Agent |
| `request_id` | `String?` | `Nullable` | Distributed tracing request UUID |
| `session_id_hash`| `String?`| `Nullable` | Salted SHA-256 hash of session |
| `before_value`| `Json?` | `Nullable` | Sensitive data snapshot before change |
| `after_value` | `Json?` | `Nullable` | Sensitive data snapshot after change |
| `reason` | `String?` | `Nullable` | Explicit administrative justification |
| `metadata` | `Json?` | `Nullable` | Freeform contextual payload |
| `schema_version`| `Int` | `@default(1)` | Payload schema version |
| `expires_at` | `DateTime` | | 90-day retention purge date |

* **Indexes:** `@@index([event_time_utc])`, `@@index([event_type])`, `@@index([actor_user_id])`, `@@index([target_type, target_id])`, `@@index([expires_at])`, `@@index([severity])`

---

### 4.22 `ComplianceHold`
* **Table:** `public.ComplianceHold`
* **Description:** Legal / regulatory preservation holds that prevent automated deletion.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `hold_id` | `String` | `@id @default(uuid())` | Primary Key |
| `name` | `String` | | Legal hold title / designation |
| `reason` | `String` | | Formal audit or legal reason |
| `scope_filter` | `Json?` | `Nullable` | Criteria defining impacted logs |
| `created_by` | `String` | | Staff ID of issuing Owner |
| `created_at` | `DateTime` | `@default(now())` | Hold placement timestamp |
| `status` | `ComplianceHoldStatus`| `@default(ACTIVE)` | State: `ACTIVE`, `RELEASED` |
| `released_at` | `DateTime?` | `Nullable` | Release timestamp |
| `released_by` | `String?` | `Nullable` | Staff ID of Owner who lifted the hold |
| `release_reason`| `String?`| `Nullable` | Legal reason for lifting the hold |

* **Indexes:** `@@index([status])`, `@@index([created_at])`

---

### 4.23 `ComplianceHoldLog` (Junction Entity: Many-to-Many)
* **Table:** `public.ComplianceHoldLog`
* **Description:** Connects Compliance Logs to active Legal Holds to preserve evidentiary chain.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(uuid())` | Primary Key |
| `log_id` | `String` | `@relation(fields: [log_id], references: [id], onDelete: Cascade)` | Foreign Key referencing `ComplianceLog.id` |
| `hold_id` | `String` | `@relation(fields: [hold_id], references: [hold_id], onDelete: Cascade)` | Foreign Key referencing `ComplianceHold.hold_id` |
| `linked_at` | `DateTime` | `@default(now())` | Attachment timestamp |

* **Unique Constraints:** `@@unique([log_id, hold_id])`
* **Indexes:** `@@index([log_id])`, `@@index([hold_id])`

---

### 4.24 `ComplianceDailyArchive`
* **Table:** `public.ComplianceDailyArchive`
* **Description:** Cryptographically sealed daily cold archives verifying log chain integrity.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `archive_id` | `String` | `@id @default(uuid())` | Primary Key |
| `partition_date`| `DateTime` | `@unique @db.Date` | Calendar date of partition window |
| `file_name` | `String` | | Storage archive filename |
| `sha256_hash` | `String` | | SHA-256 integrity hash of archive content |
| `prev_sha256_hash`| `String?`| `Nullable` | Previous day's SHA-256 hash (blockchain link) |
| `event_count` | `Int` | | Number of audit records contained |
| `first_event_utc`| `DateTime`| | Earliest event timestamp in archive |
| `last_event_utc` | `DateTime`| | Latest event timestamp in archive |
| `size_bytes` | `Int` | | Uncompressed file size in bytes |
| `status` | `ArchiveStatus`| `@default(SEALED)` | Verification state: `SEALED`, `VERIFIED`, `TAMPERED` |
| `verified_at` | `DateTime?` | `Nullable` | Timestamp of last automated verification |
| `created_at` | `DateTime` | `@default(now())` | Timestamp archive was generated |

* **Indexes:** `@@index([partition_date])`, `@@index([status])`

---

### 4.25 `ComplianceAccessAudit`
* **Table:** `public.ComplianceAccessAudit`
* **Description:** Access audit tracking all viewing, searching, and exporting in compliance portal.

| Field Name | Type | Constraints / Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(uuid())` | Primary Key |
| `timestamp_utc`| `DateTime` | `@default(now())` | Access timestamp |
| `actor_user_id`| `String?` | `Nullable` | Staff ID accessing compliance portal |
| `actor_role` | `String?` | `Nullable` | Staff role (Owner required) |
| `action` | `String` | | Action performed (VIEW_LOGS, EXPORT, SEARCH, etc.) |
| `query_params` | `Json?` | `Nullable` | Query string parameters searched |
| `resource_id` | `String?` | `Nullable` | Specific log or hold inspected |
| `reason` | `String?` | `Nullable` | Declared reason for viewing audit logs |
| `source_ip` | `String?` | `Nullable` | Client IP address |
| `user_agent` | `String?` | `Nullable` | Browser User-Agent header |
| `status` | `String` | | `SUCCESS`, `DENIED`, `ERROR` |
| `details` | `Json?` | `Nullable` | Supplemental diagnostic details |

* **Indexes:** `@@index([timestamp_utc])`, `@@index([actor_user_id])`, `@@index([action])`

---

## 5. Relationship Cardinality Matrix

The following table summarizes all 22 explicit database relationships, identifying parents, children, foreign keys, cardinality notations, and cascade behavior.

| Parent Entity | Child Entity | Foreign Key (Child) | Cardinality | Relationship Description | Cascade Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Staff` | `PasswordResetToken` | `staff_id` | `1 to 0..N` (`Staff ||--o{ PasswordResetToken`) | Staff owns password recovery tokens | `ON DELETE CASCADE` |
| `Staff` | `Attendance` | `staff_id` | `1 to 0..N` (`Staff ||--o{ Attendance`) | Staff logs attendance records | `ON DELETE CASCADE` |
| `Staff` | `Payment` | `processed_by` | `1 to 0..N` (`Staff ||--o{ Payment`) | Cashier staff processes transactions | `RESTRICT / NO ACTION` |
| `Staff` | `Guest` | `verified_by` | `0..1 to 0..N` (`Staff \|o--o{ Guest`) | Staff verifies guest identification | `SET NULL / OPTIONAL` |
| `Staff` | `CleaningTask` | `assigned_to` | `0..1 to 0..N` (`Staff \|o--o{ CleaningTask`) | Cleaner staff assigned to room cleaning | `SET NULL / OPTIONAL` |
| `Staff` | `RoomRate` | `created_by` | `1 to 0..N` (`Staff ||--o{ RoomRate`) | Management staff creates room rates | `RESTRICT / NO ACTION` |
| `Staff` | `Notice` | `created_by` | `1 to 0..N` (`Staff ||--o{ Notice`) | Staff authors company notices | `RESTRICT / NO ACTION` |
| `Staff` | `StaffMessage` | `sender_id` | `1 to 0..N` (`Staff ||--o{ StaffMessage`) | Staff member sends internal messages | `ON DELETE CASCADE` |
| `Staff` | `StaffMessage` | `recipient_id` | `0..1 to 0..N` (`Staff \|o--o{ StaffMessage`) | Staff member receives direct messages | `ON DELETE CASCADE` |
| `Staff` | `Notification` | `recipient` | `0..1 to 0..N` (`Staff \|o--o{ Notification`) | Staff member receives push notification | `SET NULL / OPTIONAL` |
| `Staff` | `AuditLog` | `staff_id` | `1 to 0..N` (`Staff ||--o{ AuditLog`) | Staff member triggers audit log entry | `RESTRICT / NO ACTION` |
| `Room` | `Booking` | `room_id` | `1 to 0..N` (`Room ||--o{ Booking`) | Room allocated to guest reservation | `RESTRICT / NO ACTION` |
| `Room` | `CleaningTask` | `room_id` | `1 to 0..N` (`Room ||--o{ CleaningTask`) | Room targeted by housekeeping task | `RESTRICT / NO ACTION` |
| `Guest` | `Booking` | `guest_id` | `1 to 0..N` (`Guest ||--o{ Booking`) | Guest places stay booking | `RESTRICT / NO ACTION` |
| `Booking` | `Bill` | `booking_id` | `1 to 0..N` (`Booking ||--o{ Bill`) | Booking generates billing folio | `ON DELETE CASCADE` |
| `Booking` | `Payment` | `booking_id` | `1 to 0..N` (`Booking ||--o{ Payment`) | Booking settles charges via payments | `ON DELETE CASCADE` |
| `Booking` | `FoodOrder` | `booking_id` | `1 to 0..N` (`Booking ||--o{ FoodOrder`) | Booking places kitchen food orders | `ON DELETE CASCADE` |
| `FoodOrder` | `OrderItem` | `order_id` | `1 to 1..N` (`FoodOrder ||--\|{ OrderItem`) | Food order contains line items | `ON DELETE CASCADE` |
| `MenuItem` | `OrderItem` | `item_id` | `1 to 0..N` (`MenuItem ||--o{ OrderItem`) | Menu item ordered in line item | `RESTRICT / NO ACTION` |
| `MenuItem` | `MenuItemIngredient`| `item_id` | `1 to 0..N` (`MenuItem ||--o{ MenuItemIngredient`)| Menu item links to required stock (M:N)| `ON DELETE CASCADE` |
| `Inventory` | `MenuItemIngredient`| `inventory_id` | `1 to 0..N` (`Inventory ||--o{ MenuItemIngredient`)| Inventory supply consumed by menu dish | `ON DELETE CASCADE` |
| `Supplier` | `Inventory` | `supplier_id` | `1 to 0..N` (`Supplier ||--o{ Inventory`) | Supplier supplies stock inventory | `RESTRICT / NO ACTION` |
| `ComplianceLog` | `ComplianceHoldLog` | `log_id` | `1 to 0..N` (`ComplianceLog ||--o{ ComplianceHoldLog`)| Compliance log protected by hold (M:N) | `ON DELETE CASCADE` |
| `ComplianceHold`| `ComplianceHoldLog` | `hold_id` | `1 to 0..N` (`ComplianceHold ||--o{ ComplianceHoldLog`)| Legal hold attaches to compliance log | `ON DELETE CASCADE` |

---

## 6. Codebase Architecture Cross-Reference

Below is the mapping connecting database entities to their corresponding Next.js API endpoints, business logic services, and frontend pages:

| Entity | Primary API Routes | Service / Controller Logic | Frontend Interface Pages |
| :--- | :--- | :--- | :--- |
| `Staff` | `/api/staff`, `/api/staff/[id]`, `/api/auth/[...nextauth]` | `lib/auth.ts`, `lib/roles.ts` | `/app/(auth)/staff`, `/app/login` |
| `Attendance` | `/api/staff/attendance` | `app/api/staff/attendance/route.ts` | `/app/(auth)/staff` |
| `Room` | `/api/rooms`, `/api/rooms/[id]`, `/api/rooms/[id]/urgent`, `/api/receptionist/rooms` | `app/api/rooms/route.ts` | `/app/(auth)/rooms`, `/app/(auth)/receptionist` |
| `RoomRate` | `/api/rates`, `/api/rates/[id]`, `/api/rates/resolve` | `lib/billing-logic.ts` (`calculateStayPricing`) | `/app/(auth)/rooms` |
| `Guest` | `/api/guests`, `/api/guests/[id]`, `/api/guests/lookup` | `app/api/guests/route.ts`, Cloudinary storage | `/app/(auth)/guests`, `/app/(auth)/receptionist` |
| `Booking` | `/api/bookings`, `/api/bookings/[id]/checkin`, `/api/bookings/[id]/checkout`, `/api/bookings/[id]/transfer` | `lib/checkout-service.ts`, `lib/billing-logic.ts` | `/app/(auth)/receptionist`, `/app/(auth)/dashboard` |
| `Bill` | `/api/bookings/[id]/billing`, `/api/receptionist/bills` | `lib/billing-logic.ts`, `lib/invoice-service.ts` | `/app/(auth)/receptionist` |
| `Payment` | `/api/bookings/[id]/deposit`, `/api/bookings/[id]/checkout` | `lib/checkout-service.ts` (`processCheckoutTransaction`) | `/app/(auth)/receptionist` |
| `FoodOrder` | `/api/kitchen/orders`, `/api/kitchen/orders/[id]` | `app/api/kitchen/orders/route.ts` | `/app/(auth)/kitchen` |
| `MenuItem` | `/api/kitchen/menu`, `/api/kitchen/menu/[id]` | `app/api/kitchen/menu/route.ts` | `/app/(auth)/kitchen` |
| `Inventory` & `Supplier` | `/api/inventory`, `/api/inventory/[id]`, `/api/inventory/suppliers` | `app/api/inventory/route.ts` | `/app/(auth)/inventory` |
| `CleaningTask` | `/api/cleaner/tasks`, `/api/cleaner/tasks/[id]` | `app/api/cleaner/tasks/route.ts` | `/app/(auth)/cleaner` |
| `StaffMessage` | `/api/messages` | `app/api/messages/route.ts` | Global Header / Message Center |
| `Notice` | `/api/notices`, `/api/notices/[id]` | `app/api/notices/route.ts` | `/app/(auth)/notices` |
| `Notification` | `/api/notifications`, `/api/notifications/unread`, `/api/notifications/[id]` | `lib/notifications.ts` | `components/notification-bell.tsx` |
| `AuditLog` | `/api/reports/data` | `lib/audit.ts` (`logAudit`) | `/app/(auth)/reports` |
| `ComplianceLog` | `/api/compliance/logs`, `/api/compliance/export`, `/api/compliance/search` | `lib/compliance/logger.ts`, `lib/compliance/retention.ts` | `/app/(auth)/compliance` |
| `ComplianceHold` | `/api/compliance/holds`, `/api/compliance/holds/[id]/release` | `lib/compliance/retention.ts` | `/app/(auth)/compliance` |
| `ComplianceDailyArchive`| `/api/compliance/integrity` | `lib/compliance/archiver.ts` (`verifyDailyArchivesIntegrity`)| `/app/(auth)/compliance` |
| `ComplianceAccessAudit`| `/api/compliance/access-history` | `lib/compliance/auth.ts` (`auditComplianceAccess`) | `/app/(auth)/compliance` |
