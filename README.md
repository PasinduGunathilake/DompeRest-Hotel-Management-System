# Grand Plaza Hotel Management System (HMS) — Developer Manual & System Guide

**Date:** 28 October 2026  
**Team:** HMS Development Team  
**Supervisor:** Dr. (Ms.) J. Samantha Tharani  
**Mentor:** Ms. Nirupa Ariyarathnam  

---

## Table of Contents
1. [Introduction](#1-introduction)
   - [1.1 Purpose](#11-purpose)
   - [1.2 About the Software](#12-about-the-software)
   - [1.3 Objectives and Impact](#13-objectives-and-impact)
   - [1.4 Solved Challenges](#14-solved-challenges)
2. [System Architecture Overview](#2-system-architecture-overview)
   - [Layer 1: Presentation Layer](#1-presentation-layer)
   - [Layer 2: API & Routing Layer](#2-api--routing-layer)
   - [Layer 3: Business Logic & Domain Services Layer](#3-business-logic--domain-services-layer)
   - [Layer 4: Data Access & ORM Layer](#4-data-access--orm-layer)
   - [Layer 5: Storage & Database Layer](#5-storage--database-layer)
3. [System Diagrams & Specifications](#3-system-diagrams--specifications)
   - [3.1 High-Level Architecture Diagram](#31-high-level-architecture-diagram)
   - [3.2 Use Case Diagram Specification](#32-use-case-diagram-specification)
   - [3.3 Entity Relationship Diagram & Relational Model](#33-entity-relationship-diagram--relational-model)
   - [3.4 Class & Domain Service Architecture Specification](#34-class--domain-service-architecture-specification)
4. [Getting Started & Local Setup](#4-getting-started--local-setup)
   - [Prerequisites & Installation Steps](#prerequisites--installation-steps)
   - [Separate System Administrator Access](#separate-system-administrator-access)
   - [Login Credentials Directory](#login-credentials-directory)
   - [Seeded Database Context](#seeded-database-context)
5. [Deployment & Learn More](#5-deployment--learn-more)

---

## 1. Introduction

### 1.1 Purpose
This document serves as an exhaustive technical guide and developer reference for the **Grand Plaza Hotel Management System (HMS)**, an enterprise web application designed to streamline, synchronize, and digitize core hospitality operations within boutique and luxury hotels.

The manual provides an in-depth architectural breakdown, database relational design specifications, role-based access control (RBAC) definitions, critical domain transaction lifecycles, and testing methodologies for incoming software engineers, systems analysts, and technical evaluators. By centralizing guest reservations, dynamic multi-rate billing folios, room transfers, room-service culinary orders, and automated housekeeping dispatches, Grand Plaza HMS eliminates fragmented paperwork, prevents billing leakage, and ensures regulatory compliance.

### 1.2 About the Software
Grand Plaza HMS is an internal, staff-facing web platform developed using a modern full-stack TypeScript architecture on the **Next.js (App Router)** and **React 19** framework. It establishes a real-time operational bridge across six distinct hotel staff roles: **System Administrator**, **Hotel Owner**, **General Manager**, **Front Desk Receptionist**, **Kitchen Cook**, and **Housekeeping Cleaner**.

Backend operations leverage Next.js Server Actions and Route Handlers coupled with **Prisma ORM (v6.19)** and **PostgreSQL**. The platform features:
* **Interactive Room Matrix Grid:** Color-coded room tracking (`Available`, `Occupied`, `Dirty`, `Cleaning_In_Progress`, `Cleaned`) with immediate check-in and future booking scheduling.
* **Atomic Room Transfers:** Mid-stay guest room transfers with automated status updates and prioritized cleaning tasks for vacated rooms.
* **Unified Checkout & Folio Engine:** Aggregation of calendar-resolved stay tariffs, restaurant tabs, and incidentals into single PDF folios with advance deposit deductions.
* **Housekeeping Load Balancer:** Automated allocation of dirty rooms upon checkout to the on-duty cleaner with the fewest active tasks.
* **Inventory-Integrated Culinary Kanban:** Recipe ingredient tracking (`MenuItemIngredient`) with atomic stock deduction upon order progression to preparation.
* **Authoritative 90-Day Compliance Retention Engine:** System Administrator and Owner access controls, automated PII sanitization, active legal hold preservation, and daily SHA-256 chained JSONL archives.

### 1.3 Objectives and Impact

#### Primary Objectives
* **Eliminate Paperwork & Communication Delays:** Replace manual registers, paper dockets, and telephone calls with real-time digital state machines.
* **Prevent Folio Revenue Leakage:** Automatically attach dining orders and incidentals to active bookings so that all charges are settled before checkout.
* **Minimize Room Turnover Latency:** Instantly notify and assign cleaning staff when a room becomes dirty or requires urgent turnaround.
* **Guarantee Double-Booking Immunity:** Prevent date overlaps through atomic database-level date collision queries ($CheckIn < ExistingEnd \land CheckOut > ExistingStart$).
* **Ensure Recipe-Driven Stock Depletion:** Atomically decrement raw ingredients when meals are prepared, rejecting orders if stock is insufficient.
* **Enforce Statutory Regulatory Compliance:** Preserve an unalterable, WORM-compliant audit trail of all administrative and operational actions for 90 days.

#### Stakeholder Impact
* **For System Administrators & Owners:** Complete operational oversight via live analytics (occupancy velocity, revenue breakdowns, RevPAR metrics, and exclusive access to compliance archives and system configuration).
* **For General Managers:** Efficient management of staff salaries, shift attendance, room inventories, custom seasonal rates, and company notices.
* **For Front Desk Receptionists:** Fast guest intake with ID uploads, visual room assignment, mid-stay room transfers, and instant PDF invoice generation.
* **For Culinary Staff (Kitchen):** Digital Kanban board tracking room numbers, preparation timers, special dietary requirements, and live menu stock toggles.
* **For Housekeeping Cleaners:** Mobile-friendly personal queues, priority indicators (VIP/Urgent), and one-click status transitions that instantly inform the front desk.
* **For Hotel Guests:** Accelerated check-in and checkout, accurate itemized billing, prompt room service, and spotless room preparation.

### 1.4 Solved Challenges
* **Lost Restaurant Tabs & Uncollected Invoices:** Room-service dockets frequently failed to reach reception before guest departure. HMS directly links `FoodOrder` and `OrderItem` models to the active `Booking`, automatically consolidating them into the final `Bill`.
* **Room Turnaround Bottlenecks:** Vacated rooms often sat unattended for hours. HMS triggers an auto-cleaner allocator upon checkout that queries active task loads across all clocked-in cleaners and dispatches the task immediately.
* **Overlapping Reservations:** Ledger-based bookings frequently created double-booking conflicts during peak periods. HMS executes atomic database transactions verifying date intervals prior to booking confirmation.
* **Inventory Stockout Collisions:** Orders were accepted for items whose raw ingredients were exhausted. HMS evaluates `MenuItemIngredient` recipes and enforces atomic stock deductions, returning HTTP 409 Conflict if stock is insufficient.
* **Staff Attendance Tracking Gaps:** Sign-in books allowed retrospective clock-in entries. HMS binds login to an automated attendance hook that logs the timestamp and alerts management in real time.
* **Audit & Legal Compliance Deficiencies:** Ordinary logging fails regulatory standards. HMS implements a 90-day retention engine with legal hold overrides, SHA-256 chain verification, and privileged administrative access restrictions.

---

## 2. System Architecture Overview

The system is constructed using a multi-tiered, modular enterprise web architecture optimized for type safety, transactional integrity, and low latency.

```
+-----------------------------------------------------------------------------------+
|                            1. PRESENTATION LAYER                                  |
|   Next.js App Router (React 19) | Tailwind CSS | Framer Motion | Recharts | jsPDF |
|  - Admin Dashboard (/dashboard, /system-admin, /reports, /staff)                  |
|  - Front Desk Matrix (/receptionist, /receptionist/billing)                       |
|  - Kitchen Kanban (/kitchen, /kitchen/menu)                                       |
|  - Housekeeping Portal (/cleaner)                                                 |
|  - Compliance & Legal Holds (/compliance)                                         |
+-----------------------------------------------------------------------------------+
                                         │  (HTTPS / REST / JSON)
                                         ▼
+-----------------------------------------------------------------------------------+
|                            2. API & ROUTING LAYER                                 |
|  - Edge Security & RBAC Middleware (middleware.ts)                                |
|  - REST API Gateway (app/api/**/route.ts)                                         |
|  - NextAuth Credentials & JWT Provider (app/api/auth/[...nextauth])               |
|  - Multipart File Upload Controller (app/api/upload)                              |
|  - Notification Dispatch Service (lib/notifications.ts)                           |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                    3. BUSINESS LOGIC & DOMAIN SERVICES LAYER                      |
|  - Stay Pricing Resolver (lib/billing-logic.ts)                                   |
|  - Folio Checkout Engine (lib/checkout-service.ts)                                |
|  - Housekeeping Load Balancer (lib/checkout-service.ts, app/api/cleaner/tasks)   |
|  - Room Transfer & Urgent Escalation Services                                     |
|  - Recipe-Driven Stock Depletion Engine                                           |
|  - PDF Folio Generation Service (lib/invoice-service.ts)                          |
|  - 90-Day Retention, Chaining & Sanitization Engine (lib/compliance/*)            |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                         4. DATA ACCESS & ORM LAYER                                |
|  - Prisma Client with Resilience & Retry Wrapper (lib/prisma.ts)                  |
|  - Relational Schema: 25 Models, 10 Custom Enums (prisma/schema.prisma)           |
+-----------------------------------------------------------------------------------+
                                         │
                                         ▼
+-----------------------------------------------------------------------------------+
|                        5. STORAGE & DATABASE LAYER                                |
|  - PostgreSQL Relational Database (Bookings, Folios, Orders, Accounts)            |
|  - Sealed JSONL Compliance Archives with SHA-256 Chaining (storage/compliance/*)  |
|  - Cloudinary Object Storage with Local Disk Fallback (public/uploads)            |
+-----------------------------------------------------------------------------------+
```

### 1. Presentation Layer
Encapsulates all client-side surfaces rendered using Next.js App Router, Tailwind CSS, Framer Motion, and Recharts.

#### Components:
* **Administrative Command Dashboard (`/dashboard`, `/system-admin`, `/reports`, `/staff`):** Visual display of occupancy rates, revenue distributions (Stay charges vs. Kitchen revenue), and employee attendance registries with Excel (`xlsx`) export.
* **Front Desk Receptionist Matrix (`/receptionist`, `/receptionist/billing`):** Interactive room grid, check-in registration modal, mid-stay room transfer dialog, and checkout folio settling desk.
* **Kitchen Order Kanban Board (`/kitchen`, `/kitchen/menu`):** Columnar order processing board (`New Orders`, `Preparing`, `Served Today`) with ingredient availability management.
* **Housekeeping Floor Portal (`/cleaner`):** Mobile interface for cleaners displaying assigned tasks, room numbers, priorities, and status triggers.
* **Compliance & Legal Hold Interface (`/compliance`):** Privileged security portal featuring multi-criteria event searches, active legal hold creation, and archive integrity verification.
* **Staff Messaging & Notices Bulletin (`/notices`):** Peer-to-peer and departmental messaging with automatic 24-hour cleanup.

#### Responsibilities:
* Provide intuitive, responsive user interfaces across mobile and desktop devices.
* Enforce client-side input validation using Zod and React Hook Form.
* Deliver instant user feedback via toast notifications (`sonner`) and notification bell popovers.
* Programmatically generate and download PDF receipts and Excel reports.

#### Core Functionalities:
* Displays real-time room availability matrix and reservation schedules.
* Facilitates guest identity documentation uploads and previewing.
* Displays live Kanban order pipelines for kitchen staff.
* Queues, assigns, and tracks housekeeping cleaning routines.
* Renders comprehensive financial, stay, and compliance audit reports.

---

### 2. API & Routing Layer
Acts as the primary communication and security boundary between client interfaces and server services.

#### Components:
* **Next.js REST API Gateway (`app/api/**/route.ts`):** 18+ modular route handlers governing bookings, room matrix, culinary orders, housekeeping tasks, staff, rates, inventory, compliance, and messaging.
* **Security & RBAC Middleware (`middleware.ts`):** Edge-compatible route guard verifying JWT tokens and enforcing strict role boundaries.
* **Authentication Controller (`app/api/auth/[...nextauth]`):** Credentials provider handling `bcryptjs` password verification, JWT payload signing, and auto-attendance hooks.
* **Document Upload Handler (`app/api/upload`):** Multipart form-data parser supporting image and PDF uploads up to 5MB, routing to Cloudinary CDN with local disk fallback.
* **Notification Dispatch Service (`lib/notifications.ts`):** Asynchronous broadcast service delivering targeted alerts to specific staff members or roles.

#### Responsibilities:
* Validate incoming request payloads against declarative Zod schemas.
* Authenticate user credentials and enforce role authorizations.
* Route requests to domain services and handle database errors uniformly.

#### Core Functionalities:
* Manages staff login sessions with encrypted JWT tokens.
* Exposes RESTful endpoints for hotel operations.
* Enforces role protection across `/compliance`, `/system-admin`, `/staff`, `/rooms`, `/kitchen`, `/cleaner`, and `/receptionist`.
* Dispatches alerts for food orders, checkouts, room transfers, and task completions.

---

### 3. Business Logic & Domain Services Layer
Encapsulates all domain-specific hospitality calculations, state-machine transitions, and transactional guarantees.

#### Components:
* **Dynamic Pricing & Stay Calculation Resolver (`lib/billing-logic.ts`):** Resolves stay durations across calendar nights, checks active seasonal rate overrides (`RoomRate`), and computes base versus peak stay charges.
* **Folio Billing Settlement Engine (`lib/checkout-service.ts`):** Aggregates room tariffs, kitchen tabs, and manual incidentals; applies discounts and taxes; reconciles prior advance deposits; and records final payments or refund liabilities.
* **Room Transfer Service (`app/api/bookings/[id]/transfer`):** Executes atomic room swaps, marks the vacated room as `Dirty`, and generates a high-priority cleaning task.
* **Urgent Cleaning Escalation Service (`app/api/rooms/[id]/urgent`):** Upgrades cleaning priority to urgent and dispatches targeted alerts to housekeeping staff.
* **Housekeeping Load Balancer (`lib/checkout-service.ts` & `app/api/cleaner/tasks`):** Computes active cleaning queues across all on-duty cleaners upon checkout and automatically assigns the newly dirty room to the cleaner with the lowest workload.
* **Kitchen Inventory Consumption Engine (`app/api/kitchen/orders`):** Intersects incoming food orders with recipe ingredient requirements (`MenuItemIngredient`), verifies available stock, and executes atomic stock decrements.
* **PDF Invoice Rendering Engine (`lib/invoice-service.ts`):** Programmatically constructs clean, formatted hotel invoice receipts using `jsPDF`.
* **Authoritative Compliance Engine (`lib/compliance/`):** Strips sensitive authentication credentials, assigns 90-day expiration timestamps, respects legal hold overrides, and compiles daily SHA-256 chained archives.

#### Responsibilities:
* Enforce transactional consistency across multiple database entities using Prisma `$transaction`.
* Ensure that business rules (date overlap prevention, stock availability) cannot be bypassed.
* Separate computational algorithms from HTTP routing logic for testability.

#### Core Functionalities:
* Computes multi-rate stay pricing with tax and discount adjustments.
* Executes atomic checkout transitions (Folio creation $\rightarrow$ Room Dirty $\rightarrow$ Cleaner Allocation).
* Executes atomic room transfer transitions (New room Occupied $\rightarrow$ Old room Dirty $\rightarrow$ Priority Cleaning Task).
* Deducts ingredient stock atomically upon order cooking status progression.
* Generates downloadable, base64-encoded PDF folio receipts.

---

### 4. Data Access & ORM Layer
Bridges application business logic with the underlying relational database engine.

#### Components:
* **Prisma ORM Client (`lib/prisma.ts`):** Auto-generated, fully typed database client providing compile-time type safety across all database queries.
* **Connection Resiliency Utility (`withDatabaseRetry`):** Automatically retries transient database connection drops or deadlocks.
* **Prisma Schema (`prisma/schema.prisma`):** Authoritative database definition containing 25 relational models, 10 custom enums, and comprehensive indexing strategies.

#### Responsibilities:
* Map relational database tuples to typed TypeScript objects.
* Manage PostgreSQL connection pooling and transaction lifecycles.
* Maintain database schema integrity and execute database migrations.

---

### 5. Storage & Database Layer
Stores persistent structured records, audit logs, and media assets.

#### Components:
* **Relational Database (PostgreSQL):** Stores accounts, room inventories, bookings, folios, payments, culinary orders, and attendance logs.
* **Compliance Daily Archive Storage (`storage/compliance/archives`):** Sealed JSONL daily archives with SHA-256 cryptographic digests.
* **Cloudinary Cloud Storage & Local Disk Fallback (`public/uploads`):** Secure object storage repository hosting guest identity documents and staff attachments.

---

## 3. System Diagrams & Specifications

### 3.1 High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Presentation Layer (React 19 / Next.js App Router)"]
        UI_Admin["Admin & Reports Dashboards (/dashboard, /system-admin, /reports)"]
        UI_Front["Front Desk Receptionist Grid (/receptionist, /billing)"]
        UI_Kitchen["Kitchen Kanban Board (/kitchen)"]
        UI_Cleaner["Housekeeping Cleaner Portal (/cleaner)"]
        UI_Comp["Compliance & Legal Holds Portal (/compliance)"]
    end

    subgraph API ["API & Routing Layer"]
        MW["Security Middleware (middleware.ts)"]
        AuthRoute["NextAuth Provider (/api/auth)"]
        Gateway["REST API Handlers (/api/**)"]
        Upload["File Upload Controller (/api/upload)"]
    end

    subgraph Services ["Business Logic & Domain Services"]
        BillingSvc["Billing & Stay Calculator (billing-logic.ts)"]
        CheckoutSvc["Checkout & Folio Engine (checkout-service.ts)"]
        CleanerBalancer["Housekeeping Auto-Balancer"]
        InventoryEng["Recipe Inventory Decrementer"]
        PDFSvc["jsPDF Folio Generator (invoice-service.ts)"]
        CompEngine["90-Day Compliance & Retention Engine"]
    end

    subgraph DataAccess ["Data Access & Storage"]
        PrismaClient["Prisma ORM Client (lib/prisma.ts)"]
        PostgresDB[("PostgreSQL Database (25 Models)")]
        DailyArchives[("Daily Chained JSONL Archives (SHA-256)")]
        CloudStorage[("Cloudinary / Local File Storage")]
    end

    Client -->|HTTPS / JWT| MW
    MW --> Gateway
    MW --> AuthRoute
    Gateway --> Services
    Upload --> CloudStorage
    Services --> PrismaClient
    CompEngine --> DailyArchives
    PrismaClient --> PostgresDB
```

---

### 3.2 Use Case Diagram Specification

```mermaid
flowchart LR
    subgraph Actors
        SA["System Admin"]
        OW["Hotel Owner"]
        MG["General Manager"]
        RC["Receptionist"]
        CK["Cooker"]
        CL["Cleaner"]
        SYS(("System Engine"))
    end

    subgraph UseCases ["Core Hospitality Use Cases"]
        UC01["UC-01: Authenticate Staff & Auto-Clock Shift"]
        UC02["UC-02: Monitor Room Status Matrix"]
        UC03["UC-03: Register Guest & Upload ID Document"]
        UC04["UC-04: Book Room & Verify Date Availability"]
        UC05["UC-05: Record Advance Deposit & Payments"]
        UC06["UC-06: Transfer Guest Room & Flag Dirty"]
        UC07["UC-07: Escalate Urgent Cleaning Request"]
        UC08["UC-08: Place Room-Service Dining Order"]
        UC09["UC-09: Process Order & Deduct Recipe Stock"]
        UC10["UC-10: Toggle Menu Item Availability"]
        UC11["UC-11: Finalize Checkout & Generate PDF Folio"]
        UC12["UC-12: Auto Housekeeping Load Balancing"]
        UC13["UC-13: Update Cleaning Task & Room State"]
        UC14["UC-14: Configure Dynamic Seasonal Rates"]
        UC15["UC-15: Manage Staff Directory & Export Attendance"]
        UC16["UC-16: Search Compliance Logs & Enforce Legal Holds"]
        UC17["UC-17: Send Peer / Departmental Staff Message"]
        UC18["UC-18: Manage System Administrator Accounts"]
    end

    SA --> UC01 & UC15 & UC16 & UC17 & UC18
    OW --> UC01 & UC02 & UC04 & UC11 & UC14 & UC15 & UC16 & UC17
    MG --> UC01 & UC02 & UC04 & UC07 & UC14 & UC15 & UC17
    RC --> UC01 & UC02 & UC03 & UC04 & UC05 & UC06 & UC07 & UC08 & UC11 & UC17
    CK --> UC01 & UC09 & UC10 & UC17
    CL --> UC01 & UC13 & UC17
    SYS --> UC12
```

#### Actor Definitions:
* **System Administrator (`SystemAdmin`):** Privileged technical administrator with exclusive ability to manage all roles (including other System Administrators), configure hotel parameters, inspect compliance logs, and oversee system operations.
* **Hotel Owner (`Owner`):** Executive administrator with full access to financial data, staff salaries, system configs, reports, analytics, and compliance log controls.
* **General Manager (`Manager`):** Operational administrator overseeing staff, rooms, seasonal rates, attendance, and inventory.
* **Receptionist (`Receptionist`):** Front desk operator handling guest registration, bookings, dining order entries, room transfers, and checkout invoicing.
* **Cooker (`Cooker`):** Kitchen chef handling food preparation queues, order status updates, and menu item availability.
* **Cleaner (`Cleaner`):** Housekeeping staff managing cleaning task queues, room preparation, and inspection signaling.

#### Key Use Cases:
* `UC-01: Authenticate Staff & Auto-Clock Shift` (All Actors)
* `UC-02: Monitor Room Status Matrix` (Receptionist, Manager, Owner, SystemAdmin)
* `UC-03: Register Guest & Upload ID Document` (Receptionist, Manager, Owner)
* `UC-04: Book Room & Verify Date Availability` (Receptionist, Manager, Owner, SystemAdmin)
* `UC-05: Record Advance Deposit & Mid-Stay Payments` (Receptionist, Manager, Owner)
* `UC-06: Transfer Active Guest Room & Flag Vacated Cleanup` (Receptionist, Manager, Owner)
* `UC-07: Escalate Urgent Cleaning Request` (Receptionist, Manager, Owner)
* `UC-08: Place Room-Service Food Order` (Receptionist)
* `UC-09: Process Kitchen Order & Deduct Recipe Stock` (Cooker)
* `UC-10: Toggle Menu Item Availability` (Cooker)
* `UC-11: Finalize Checkout, Settle Bill & Generate PDF Receipt` (Receptionist, Manager, Owner)
* `UC-12: Execute Automated Housekeeping Load Balancing` (System Boundary / Service)
* `UC-13: Update Cleaning Task Status & Signal Cleaned Room` (Cleaner)
* `UC-14: Configure Dynamic Seasonal Rates` (Manager, Owner)
* `UC-15: Manage Staff Directory & Export Attendance to Excel` (Owner, Manager, SystemAdmin)
* `UC-16: Search Compliance Logs & Enforce Legal Holds` (Owner, SystemAdmin)
* `UC-17: Send Peer / Departmental Staff Message` (All Actors)
* `UC-18: Manage System Administrator Accounts` (SystemAdmin Only)

---

### 3.3 Entity Relationship Diagram & Relational Model

The relational database architecture is defined in `prisma/schema.prisma` and consists of **25 relational models** and **10 custom enums**:

```mermaid
erDiagram
    Staff ||--o{ PasswordResetToken : "has tokens"
    Staff ||--o{ Attendance : "logs shift"
    Staff ||--o{ Payment : "processes"
    Staff ||--o{ Guest : "verifies ID"
    Staff ||--o{ CleaningTask : "assigned to"
    Staff ||--o{ RoomRate : "creates"
    Staff ||--o{ Notice : "authors"
    Staff ||--o{ AuditLog : "records actions"
    Staff ||--o{ Notification : "receives"
    Staff ||--o{ StaffMessage : "sends / receives"

    Room ||--o{ Booking : "allocated to"
    Room ||--o{ CleaningTask : "target room"

    Guest ||--o{ Booking : "reserves"

    Booking ||--o{ Bill : "generates folio"
    Booking ||--o{ Payment : "records payments"
    Booking ||--o{ FoodOrder : "charges orders"

    FoodOrder ||--|{ OrderItem : "contains"
    MenuItem ||--o{ OrderItem : "catalog item"
    MenuItem ||--o{ MenuItemIngredient : "requires recipe"
    Inventory ||--o{ MenuItemIngredient : "depleted by"
    Supplier ||--o{ Inventory : "supplies"

    ComplianceLog }o--o{ ComplianceHold : "protected by"
    ComplianceHold ||--|{ ComplianceHoldLog : "junction"
    ComplianceLog ||--|{ ComplianceHoldLog : "junction"
```

#### Entity Relationships Specification:
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `Attendance`:** Tracks daily clock-in/out timestamps per employee.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `Payment`:** Records the cashier or receptionist who processed each transaction.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `Guest` (`VerifiedBy`):** Records the staff member who verified guest identity documents.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `CleaningTask` (`AssignedTo`):** Connects housekeeping tasks to specific cleaners.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `RoomRate`:** Links custom seasonal room rate configurations to their creator.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `Notice`:** Connects company bulletins to the authoring staff member.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `AuditLog`:** Tracks all entity mutations initiated by the staff member.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `Notification`:** Routes alerts to specific staff members.
* **`Staff` (1) $\longleftrightarrow$ ($0..N$) `StaffMessage`:** Direct messaging relationships (`SentStaffMessages`, `ReceivedStaffMessages`).
* **`Room` (1) $\longleftrightarrow$ ($0..N$) `Booking`:** Associates physical rooms with guest reservations.
* **`Room` (1) $\longleftrightarrow$ ($0..N$) `CleaningTask`:** Connects cleaning task queues to physical hotel rooms.
* **`Guest` (1) $\longleftrightarrow$ ($0..N$) `Booking`:** Connects guest profile records to their stay histories.
* **`Booking` (1) $\longleftrightarrow$ ($0..1$) `Bill`:** Links a stay to its consolidated folio billing summary.
* **`Booking` (1) $\longleftrightarrow$ ($0..N$) `Payment`:** Links advance deposits and checkout settlements to a booking.
* **`Booking` (1) $\longleftrightarrow$ ($0..N$) `FoodOrder`:** Ties room-service restaurant charges to the active booking.
* **`FoodOrder` (1) $\longleftrightarrow$ ($1..N$) `OrderItem`:** Contains individual menu items ordered within a dining ticket.
* **`MenuItem` (1) $\longleftrightarrow$ ($0..N$) `OrderItem`:** References the menu catalog for each ordered dish.
* **`MenuItem` (1) $\longleftrightarrow$ ($0..N$) `MenuItemIngredient`:** Recipe mapping linking menu dishes to required ingredients.
* **`Inventory` (1) $\longleftrightarrow$ ($0..N$) `MenuItemIngredient`:** Connects raw food inventory stock to dish recipes.
* **`Supplier` (1) $\longleftrightarrow$ ($0..N$) `Inventory`:** Records the vendor supplying each inventory stock item.
* **`ComplianceLog` ($0..N$) $\longleftrightarrow$ ($0..N$) `ComplianceHold`:** Junctioned via `ComplianceHoldLog` to exempt specific logs from 90-day expiration pruning.
* **`ComplianceDailyArchive`:** Represents sealed, chained daily JSONL archives stored with cryptographic SHA-256 digests.
* **`ComplianceAccessAudit`:** Implements immutable tamper-resistant audit trails tracking every administrative query, search, and export of compliance data.

---

### 3.4 Class & Domain Service Architecture Specification

* **`BillingLogicService` (`lib/billing-logic.ts`):**
  * `calculateStayPricing(checkIn: Date, checkOut: Date, baseRate: number, seasonalRates: RoomRateItem[]): StayPricingResult`
  * `calculateBillGrandTotal(params: BillParams): { subtotal: number; taxAmount: number; grandTotal: number }`
  * `isRoomAvailable(targetCheckIn: Date, targetCheckOut: Date, existingBookings: Booking[]): boolean`
* **`CheckoutService` (`lib/checkout-service.ts`):**
  * `processCheckoutTransaction(payload: CheckoutPayload): Promise<CheckoutTransactionResult>`
* **`InvoiceService` (`lib/invoice-service.ts`):**
  * `generateInvoicePDF(data: InvoiceData): string` (Renders Base64 Data URI)
* **`ComplianceLogger` (`lib/compliance/logger.ts`):**
  * `logComplianceEvent(input: ComplianceLogEventInput): Promise<ComplianceLog>`
  * `logComplianceAccess(params: ComplianceAccessParams): Promise<ComplianceAccessAudit>`
* **`ComplianceRetentionService` (`lib/compliance/retention.ts`):**
  * `evaluateComplianceRetention(options: RetentionRunOptions): Promise<RetentionEvaluationResult>`
* **`ComplianceArchiver` (`lib/compliance/archiver.ts`):**
  * `consolidateDailyArchive(targetDate: Date): Promise<{ success: boolean; archive?: ComplianceDailyArchive }>`
  * `runIntegrityAudit(): Promise<ArchiveIntegrityResult>`
* **`ComplianceSanitizer` (`lib/compliance/sanitizer.ts`):**
  * `sanitizeCompliancePayload<T>(data: T): T` (Strips passwords, secrets, and raw authentication tokens)
  * `computeSha256(content: string): string`

---

## 4. Getting Started & Local Setup

Follow these steps to run the Grand Plaza Hotel Management System locally:

### Prerequisites & Installation Steps

#### 1. Install Dependencies
```bash
npm install
```

#### 2. Configure Environment Variables
Create a `.env` file in the root directory and add the following keys:
```env
# Database connection URL for PostgreSQL
DATABASE_URL="postgresql://postgres:<your_password>@localhost:5432/<your_db_name>?schema=public"
DIRECT_URL="postgresql://postgres:<your_password>@localhost:5432/<your_db_name>?schema=public"

# NextAuth configuration
NEXTAUTH_SECRET="your_nextauth_secret_key"
NEXTAUTH_URL="http://localhost:3000"
```

#### 3. Setup Database Schema
Sync your database with the Prisma schema layout:
```bash
npx prisma db push
```

#### 4. Seed a Fresh Development Database (Optional)
The seed script populates sample rooms, staff accounts, kitchen menus, and stock levels. **Note:** The seed deletes existing hotel records and staff accounts before adding sample data; use it only for fresh development databases.
```bash
npx prisma db seed
```

#### 5. Create the System Administrator
After schema setup and optional sample seeding, provision the administrative account:
```bash
npx prisma generate
npm run admin:create
```
The command generates credentials (default username: `sysadmin`). For an existing database that does not yet have the role, run `npm run admin:create -- --apply-schema`.

#### 6. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to access the portal.

---

### Separate System Administrator Access

`SystemAdmin` is a distinct role with complete system oversight, separate from `Owner`. Sign in through `/login`; this role opens the protected `/system-admin` dashboard.

| Role | Default Dashboard | Account-Management Permissions |
|---|---|---|
| **System Administrator** (`SystemAdmin`) | `/system-admin` | Create and manage accounts of every role, including other System Administrators. |
| **Owner** | `/dashboard` | Create and manage hotel staff accounts; cannot create or modify System Administrators or enter `/system-admin`. |
| **Manager** | `/dashboard` | Create and manage Receptionist, Cooker, and Cleaner accounts. |

* Both System Administrators and Owners can access compliance logs and legal holds; other roles cannot.
* Users cannot deactivate their own accounts.
* Both administrative roles are exempt from attendance shift clock-ins.

---

### Login Credentials Directory

The credentials below correspond to the default development seeding configuration:

| Role | Username | Password | Access / Portal Features |
|---|---|---|---|
| **System Administrator** | `sysadmin` | `sisadminpassword` | Separate `/system-admin` dashboard; full access to accounts, hotel operations, reports, and compliance audit logs. |
| **Owner** | `admin` | `adminpassword` | Executive hotel dashboard, staff directory, financial analytics, dynamic rates, and compliance logs. |
| **Manager** | `manager1` | `managerpassword` | Manager Dashboard, creating Receptionists/Cleaners/Cookers, notices bulletin management, reports & analytics. |
| **Receptionist** | `reception1` | `receptionpassword` | Front Desk matrix, bookings management, guest profiles & ID verification, food orders, room transfers, checkout folios. |
| **Cooker** | `cook1` | `cookpassword` | Kitchen Kanban panel, active room service food orders, preparation status updates, recipe stock depletion. |
| **Cleaner** | `cleaner1` | `cleanerpassword` | Mobile cleaner dashboard, active cleaning queue, task priority indicators, room cleaning status triggers. |

---

### Seeded Database Context

* **Rooms Registry:**
  - **Standard Rooms** (`$100.00`/night): `101`, `102`, `103` (Floor 1), `201` (Floor 2)
  - **Deluxe Rooms** (`$180.00`/night): `104`, `105` (Floor 1), `202`, `203` (Floor 2)
  - **Suite Rooms** (`$350.00`/night): `204`, `205` (Floor 2)
* **Kitchen Menu Catalog:**
  - **Beverages:** House Blend Coffee (`$4.50`), Fresh Orange Juice (`$5.00`)
  - **Main Course:** Club Sandwich with Fries (`$14.00`), Penne Arrabbiata Pasta (`$16.50`)
  - **Salads & Starters:** Classic Caesar Salad (`$12.00`)
  - **Desserts:** Chocolate Fudge Cake (`$8.50`)
* **Suppliers & Inventory Stock:**
  - **Fresh Food Distributors** (`+1 234 567 8901`): Coffee Beans (kg) [Stock: 50, Reorder: 10], Flour (kg) [Stock: 100, Reorder: 20]
  - **Linen & Cleaning Supplies Ltd** (`+1 987 654 3210`): Bed Sheets (King) [Stock: 30, Reorder: 5], All-purpose Cleaner (L) [Stock: 15, Reorder: 5]

---

## 5. Deployment & Learn More

* **Production Build:**
  ```bash
  npm run build
  npm start
  ```
* **Testing:**
  ```bash
  npm run test
  ```
* **Next.js Documentation:** Visit the [Next.js Documentation](https://nextjs.org/docs) to learn more about App Router features and API routes.
* **Vercel Platform:** Learn about continuous deployment via the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying).
