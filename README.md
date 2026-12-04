# DompeRest Hotel Management System (HMS) - Developer Manual & System Guide

**Year:** 2026  
**Team:** Hotel Systems  
**Supervisor:** Dr. (Mr.) S. Shripharen  
**Mentor:** Ms. A. Nirupa, Ms. S. Thushan

**Course Code:** CSC304S3 - Team Software Project

**Team Members:**
1. L. D. S. D. J. Edirisinghe.
* Registration No: 2022/CSC/041  
* Email: iamdanirujayangana@gmail.com

2. H. M. D. D. K. Heenatiyangala.
* Registration No: 2022/CSC/022  
* Email: dinushakasun1234@gmail.com

3. A. P. P. N. Gunathilake.
* Registration No: 2022/CSC/011  
* Email: pasindugunathilake144@gmail.com 

4. D. M. U. S. K. Dissanayake.
* Registration No: 2022/CSC/096  
* Email: du6290191@gmail.com

5. M. D. T. C. Sandamal.
* Registration No: 2022/CSC/088  
* Email: taridutaridu637@gmail.com

---

## Table of Contents
1. [Introduction](#1-introduction)
   - [1.1 Purpose](#11-purpose)
   - [1.2 About the Software](#12-about-the-software)
   - [1.3 Technology Stack Overview](#13-technology-stack-overview)
   - [1.4 Objectives and Impact](#14-objectives-and-impact)
   - [1.5 Solved Challenges](#15-solved-challenges)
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
   - [3.5 Sequence Diagram](#35-sequence-diagram)
4. [Getting Started & Local Setup](#4-getting-started--local-setup)
   - [Prerequisites & Installation Steps](#prerequisites--installation-steps)
   - [Separate System Administrator Access](#separate-system-administrator-access)
   - [Login Credentials Directory](#login-credentials-directory)
   - [Seeded Database Context](#seeded-database-context)
5. [Application Deployment](#5-application-deployment)
6. [Testing Overview](#6-testing-overview)
   - [Testing Methodology & Tools](#testing-methodology--tools)
   - [Test Scenarios and Results](#test-scenarios-and-results)
   - [Testing Summary](#testing-summary)
7. [Future Development and Known Issues](#7-future-development-and-known-issues)
   - [Limitations](#limitations)
   - [Future Developments & Enhancements](#future-developments--enhancements)
8. [Team Details & Project Links](#8-team-details--project-links)

> **Full Documentation:** See the [Developer Manual PDF](./docs/DompeRest%20Hotel%20Management%20System%20Developer%20Manual.pdf) and [User Documentation](./docs/USER_DOCUMENTATION.md) in the `docs/` folder.

---

## 1. Introduction

### 1.1 Purpose
This document serves as an exhaustive technical guide and developer reference for the **DompeRest Hotel Management System (HMS)**, an enterprise web application designed to streamline, synchronize, and digitize core hospitality operations within boutique and luxury hotels.

The manual provides an in-depth architectural breakdown, database relational design specifications, role-based access control (RBAC) definitions, critical domain transaction lifecycles, and testing methodologies for incoming software engineers, systems analysts, and technical evaluators. By centralizing guest reservations, dynamic multi-rate billing folios, room transfers, room-service culinary orders, and automated housekeeping dispatches, DompeRest HMS eliminates fragmented paperwork, prevents billing leakage, and ensures regulatory compliance.

### 1.2 About the Software
DompeRest HMS is an internal, staff-facing web platform developed using a modern full-stack TypeScript architecture on the **Next.js (App Router)** and **React 19** framework. It establishes a real-time operational bridge across six distinct hotel staff roles: **System Administrator**, **Hotel Owner**, **General Manager**, **Front Desk Receptionist**, **Kitchen Cook**, and **Housekeeping Cleaner**.

Backend operations leverage Next.js Server Actions and Route Handlers coupled with **Prisma ORM (v6.19)** and **PostgreSQL**. The platform features:
* **Interactive Room Matrix Grid:** Color-coded room tracking (`Available`, `Occupied`, `Dirty`, `Cleaning_In_Progress`, `Cleaned`) with immediate check-in and future booking scheduling.
* **Atomic Room Transfers:** Mid-stay guest room transfers with automated status updates and prioritized cleaning tasks for vacated rooms.
* **Unified Checkout & Folio Engine:** Aggregation of calendar-resolved stay tariffs, restaurant tabs, and incidentals into single PDF folios with advance deposit deductions.
* **Housekeeping Load Balancer:** Automated allocation of dirty rooms upon checkout to the on-duty cleaner with the fewest active tasks.
* **Inventory-Integrated Culinary Kanban:** Recipe ingredient tracking (`MenuItemIngredient`) with atomic stock deduction upon order progression to preparation.
* **Authoritative 90-Day Compliance Retention Engine:** System Administrator and Owner access controls, automated PII sanitization, active legal hold preservation, and daily SHA-256 chained JSONL archives.

### 1.3 Technology Stack Overview
* **Frontend Framework:** Next.js 16 (App Router) & React 19
* **Language:** TypeScript 5
* **Styling & UI:** Tailwind CSS v4
* **UI Components & Icons:** Lucide React & Framer Motion
* **Backend & APIs:** Next.js Server Actions & API Routes
* **Database:** PostgreSQL (Hosted on Supabase)
* **ORM / Data Access:** Prisma ORM
* **Authentication & RBAC:** NextAuth.js (v4) & Bcrypt.js
* **Document Exporting:** jsPDF, SheetJS (XLSX)
* **Testing Framework:** Selenium & PyTest (E2E), Vitest (Unit/Integration)

### 1.4 Objectives and Impact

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

### 1.5 Solved Challenges
* **Lost Restaurant Tabs & Uncollected Invoices:** Room-service dockets frequently failed to reach reception before guest departure. HMS directly links `FoodOrder` and `OrderItem` models to the active `Booking`, automatically consolidating them into the final `Bill`.
* **Room Turnaround Bottlenecks:** Vacated rooms often sat unattended for hours. HMS triggers an auto-cleaner allocator upon checkout that queries active task loads across all clocked-in cleaners and dispatches the task immediately.
* **Overlapping Reservations:** Ledger-based bookings frequently created double-booking conflicts during peak periods. HMS executes atomic database transactions verifying date intervals prior to booking confirmation.
* **Inventory Stockout Collisions:** Orders were accepted for items whose raw ingredients were exhausted. HMS evaluates `MenuItemIngredient` recipes and enforces atomic stock deductions, returning HTTP 409 Conflict if stock is insufficient.
* **Staff Attendance Tracking Gaps:** Sign-in books allowed retrospective clock-in entries. HMS binds login to an automated attendance hook that logs the timestamp and alerts management in real time.
* **Audit & Legal Compliance Deficiencies:** Ordinary logging fails regulatory standards. HMS implements a 90-day retention engine with legal hold overrides, SHA-256 chain verification, and privileged administrative access restrictions.

---

## 2. System Architecture Overview

The system is constructed using a multi-tiered, modular enterprise web architecture optimized for type safety, transactional integrity, and low latency.
![High Level Architecture](./docs/System%20Diagrams/High-Level%20Architecture%20-%20Dompe%20Rest%20Hotel%20management%20System.svg)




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
![High Level Architecture](./docs/System%20Diagrams/High-Level%20Architecture%20-%20Dompe%20Rest%20Hotel%20management%20System.svg)

### 3.2 Use Case Diagram Specification

![Use Case](./docs/System%20Diagrams/Use%20Case%20Diagram%20(1).svg)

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

The relational database architecture is defined in `prisma/schema.prisma` and consists of **24 relational models** and **10 custom enums**:
![ER](./docs/System%20Diagrams/ER-Hotel%20Management%20System.svg)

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

![Architecture](./docs/System%20Diagrams/Class%20Diagram%20-%20Dompe%20Rest%20Hotel%20management%20System.svg)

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

### 3.5 Sequence Diagram
* **Sequence Diagram (Google Drive):** [View Sequence Diagram](https://drive.google.com/file/d/14-lC53TbSZ6CR7upCMiGspk9jzB7AwI2/view?usp=drive_link)

---

## 4. Getting Started & Local Setup

Follow these steps to run the DompeRest Hotel Management System **locally**:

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

The credentials below correspond to the **default development** seeding configuration:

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
  - **Standard Rooms** 
  - **Deluxe Rooms**
  - **Suite Rooms** 
* **Kitchen Menu Catalog:**
  - **Beverages:**
  - **Main Course:**
  - **Salads & Starters:**
  - **Desserts:**
* **Suppliers & Inventory Stock:**
  - **Fresh Food Distributors**
  - **Linen & Cleaning Supplies Ltd**

---

## 5. Application Deployment

This application is deployed live using cloud platforms:

* **Frontend & Backend - Hosted on Vercel:**
  * Both the user interface and the backend API run on Vercel as serverless functions.
  * Connects directly to our GitHub repository for automatic updates whenever code is pushed.
  * Fast global loading with built-in SSL security.
* **Database - Hosted on Supabase (PostgreSQL):**
  * A fully managed cloud PostgreSQL database.
  * Uses Supabase connection pooling (port `6543`) to handle traffic smoothly without crashing the database.

* **Production Build:**
  ```bash
  npm run build
  npm start
  ```
* **Unit Testing (Vitest):**
  ```bash
  npm run test
  ```
* **Next.js Documentation:** Visit the [Next.js Documentation](https://nextjs.org/docs) to learn more about App Router features and API routes.
* **Vercel Platform:** Learn about continuous deployment via the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying).

---

## 6. Testing Overview

The E2E testing process mainly used **Selenium WebDriver** with **Python** and **PyTest**. Test cases were organized into separate Python files based on the system's functional modules (`tests/`). Test execution results were recorded using PyTest HTML reports and documented in Google Sheets.

### Testing Methodology & Tools

* **Test Case Preparation:** Each test case tracks Test Case ID, Test Feature, Test Description, Test Data / Steps, Expected Result, Actual Result, Status (`Passed`, `Failed`, `Skipped`, or `Unconfirmed`), Severity (`Critical`, `Major`, or `Minor`), Tested By, Tested Date, and Assigned To.
* **Tools Used for Testing:**
  * **Python:** Developed automated test scripts.
  * **PyTest:** Executed test cases and evaluated assertions.
  * **pytest-html:** Generated HTML reports containing execution results.
  * **Google Sheets:** Documented test cases, descriptions, and execution status.
  * **Selenium WebDriver:** Automated browser interactions and verified web application functionality.

### Test Scenarios and Results

1. **User Login Authentication (`tests/test_login.py`):** Verified authorized login, invalid password rejection, empty required field validation, and password visibility toggle. - **Passed (4 test cases)**
2. **Guest Registration and Management (`tests/test_guests.py`):** Verified guest creation, searching, detail display, and missing required field validation. - **Passed (9 test cases)**
3. **Room Management (`tests/test_rooms.py`):** Verified room management interface, create room form, new room creation, and missing room number/floor validation. - **Passed (6 test cases)**
4. **Room Booking and Guest Check-In (`tests/test_bookings.py`):** Verified guest/room selection, booking duration and total calculation, advance deposit payment methods, check-in completion, and invalid date rejection. - **Passed (12 test executions)**
5. **Housekeeping Management (`tests/test_cleaning.py`, `tests/test_cleaning_checkout.py`):** Verified cleaning tasks, room status changes, and automatic dirty/cleaning task creation on checkout. - **9 documented cases (7 previously reported passed)**
6. **Inventory Management:** Verified inventory statistics, refresh, search, status filters, Add Stock/Supplier forms, and required field validation. - **Passed (8 test cases)**
7. **Kitchen Order Management (`tests/test_foods.py`):** Verified kitchen statistics, order board sections (`New Orders`, `Preparing`, `Served Today`), order actions, and Menu Catalog navigation. — **8 documented test cases**
8. **Kitchen Menu Management (`tests/test_foods.py`):** Verified menu search, category filters, Add/Edit Menu Item forms, mandatory field validation, and availability controls. - **Passed (10 test cases)**
9. **Compliance Management:** Verified compliance dashboard statistics, event table, search/filters, date presets, pagination, Daily Archives, Legal Holds, Retention, and Access sections. - **12 test cases (10 previously reported passed)**

### Testing Summary

* **Total documented test executions:** 78
* **Passed:** 66
* **Failed:** 2
* **Skipped:** 2
* **Full Test Cases Sheet:** [Google Sheets Test Cases](https://docs.google.com/spreadsheets/d/1khn8WHT8srJmUMXb10H6xwcd-s7ZtlEaKJVmvsTqEZI/edit?usp=sharing)

---

## 7. Future Development and Known Issues

### Limitations

1. **Manual Identity & Account Verification:**
   * New employee accounts remain inactive until an Owner or Manager manually approves them and assigns a role.
   * Receptionists must manually view guest ID or passport photos to verify them.
   * The system cannot automatically read text from ID photos or connect to government identity databases.
2. **Connectivity & Mobile Limitations:**
   * Offline mode is not currently supported for Housekeeping (`/cleaner`) or Kitchen (`/kitchen`) web interfaces.
   * In physical areas with poor Wi-Fi connectivity (e.g., basements, elevators, concrete guest floor corridors), housekeepers cannot view their queue or update room cleaning statuses.
   * Staff only receive alerts when the browser tab is open; notifications do not pop up if the browser is closed.
3. **Scalability:**
   * The database is designed for one hotel only. It cannot manage multiple hotel branches from the same account without database changes.
4. **Lack of Integrations with Third-Party Systems:**
   * Bookings from travel websites must be typed in manually, which creates a small risk of double bookings.
   * Cashiers must manually record payments (cash, card, and bank transfer); there is no automatic payment gateway.
5. **Storage & Attachment Management Constraints:**
   * Generating large PDF invoices happens directly inside the application, which can temporarily slow down the server during large group checkouts.

### Future Developments & Enhancements

* **Online Guest Booking & Payments:** Allow guests to book online and accept secure payments via PayHere and Stripe.
* **OTA Channel Synchronization:** Automatically sync room availability with external booking sites (like Booking.com) to avoid overbooking.
* **Automated Payroll & OT:** Automatically calculate monthly staff salaries and overtime (OT) directly from daily attendance records.

---

## 8. Team Details & Project Links

| Name | Registration No | Email | Role |
|---|---|---|---|
| L. D. S. D. J. Edirisinghe | 2022/CSC/041 | iamdanirujayangana@gmail.com | Team Leader |
| H. M. D. D. K. Heenatiyangala | 2022/CSC/022 | dinushakasun1234@gmail.com | Backend Developer |
| A. P. P. N. Gunathilake | 2022/CSC/011 | pasindugunathilake144@gmail.com | Frontend Developer |
| D. M. U. S. K. Dissanayake | 2022/CSC/096 | du6290191@gmail.com | UX/UI Designer |
| M. D. T. C. Sandamal | 2022/CSC/088 | taridutaridu637@gmail.com | QA |

* **GitHub Repository:** [https://github.com/dkasun2001/hotel-management-system](https://github.com/dkasun2001/hotel-management-system)
* **Deployed URL:** [https://grandplaza.vercel.app/login](https://grandplaza.vercel.app/login)
