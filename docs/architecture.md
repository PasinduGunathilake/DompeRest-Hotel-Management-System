# Grand Plaza Hotel Management System (HMS) — System Architecture Overview

This document provides a comprehensive architectural specification of the **Grand Plaza Hotel Management System (HMS)**. The system is built on a multi-tier, decoupled enterprise architecture designed for luxury boutique hotel operations. It leverages Next.js (App Router with React 19), NextAuth.js authentication, Prisma ORM, a PostgreSQL relational database on Supabase, Cloudinary media storage, and an append-only cryptographic compliance archiving subsystem.

---

## 1. High-Level Architecture Diagram

The diagram below illustrates the end-to-end data flow, system boundaries, architectural layers, and protocol interfaces across the entire application stack:

![Architecture](./diagrams/Architecture%20Diagram.drawio%20(1).svg)

## 2. High-Level Architecture Description

The application conforms to a classic 5-tier architecture that cleanly separates presentation concerns, API routing and authentication, business logic, object-relational mapping, and persistent physical storage.

### 2.1 Presentation Layer
* **Next.js 16+ App Router Architecture**: Built using a hybrid rendering model where sensitive layout metadata and access verification are resolved on the server, while interactive dashboards, room grids, and forms run as React 19 Client Components (`"use client"`).
* **Role-Tailored Portals**: The UI dynamically bifurcates into distinct, dedicated user experiences tailored for specific job functions:
  * *Front Desk Portal (`/receptionist`)*: Displays an interactive, color-coded room matrix grid (Available, Occupied, Dirty, Cleaning, Cleaned), inline reservation creation, guest search autocomplete, document upload triggers, and folio checkout desks.
  * *Executive Management Dashboard (`/dashboard`, `/reports`)*: Interactive charts powered by `Recharts` visualizing room occupancy trends, revenue streams (room charges vs. restaurant orders), and Excel export capabilities (`xlsx`) for staff payroll attendance.
  * *Kitchen Display System (KDS) (`/kitchen`)*: High-throughput Kanban board with order status columns (*New Orders*, *Preparing*, *Served*) and instantaneous menu availability toggles.
  * *Housekeeping Portal (`/cleaner`)*: Mobile-optimized task queue allowing housekeepers to mark rooms *In Progress* and *Cleaned* while moving across floors.
  * *90-Day Regulatory Compliance Portal (`/compliance`)*: Restricted to Owners and System Administrators, providing forensic audit log inspection, multi-criteria filtering, CSV/JSONL exports, legal hold creation, and cryptographic integrity verification.
  * *System Administration Portal (`/system-admin`)*: Emergency unlock tools, administrative account management, and multi-department operational overview.
* **Component Framework & Styling**: Styled using Tailwind CSS v4 alongside Radix UI accessible headless primitives, Lucide icons, and Sonner toast notifications for feedback.

### 2.2 API & Routing Layer
* **Security Edge Middleware (`middleware.ts`)**: Sits in front of all HTTP traffic. Intercepts incoming requests before hitting route handlers, verifies the validity of encrypted NextAuth JSON Web Tokens (JWT), and evaluates the user's role against route permission matrices. Unauthorized attempts are rejected or redirected to an `/unassigned` fallback portal.
* **Authentication Engine (`app/api/auth/[...nextauth]/route.ts`)**: Implements NextAuth.js credentials authorization against Bcrypt salted hashes stored in the `Staff` database table. On successful authentication:
  * Issues an encrypted stateless HTTP-only session JWT.
  * Invokes an automated post-auth attendance hook that checks if the staff member has clocked in today; if not, it automatically records a clock-in record (`status = "present"`).
* **REST API Route Handlers (`app/api/*`)**: Server-side modular TypeScript endpoints accepting JSON payloads or `multipart/form-data`. Each route encapsulates parameter validation (via Zod or schema checks), role authorization checks (`requireRole`), error handling, and invocation of service domain logic.

### 2.3 Business Logic & Domain Services Layer (`lib/`)
The core domain operations of the hotel are decoupled from the HTTP transport layer into reusable service modules:
* **Checkout & Task Allocation Service (`lib/checkout-service.ts`)**: Coordinates guest checkouts within an atomic database transaction:
  * Computes advance deposits paid versus total charges to determine net balance due or refund due.
  * Updates booking status to `Checked_Out` and shifts room operational state to `Dirty`.
  * Executes a load-balancing algorithm that queries all active, clocked-in cleaners on shift, tallies their active task counts, and assigns the new cleaning task to the cleaner with the lowest active workload.
* **Dynamic Billing & Pricing Engine (`lib/billing-logic.ts`)**: Resolves stay room charges across seasonal and promo pricing tiers (`calculateStayPricing`). It evaluates date ranges, applies overrides, sums itemized nights, and computes subtotals, discretionary discounts, and percentage-based taxes.
* **Invoice Generation Service (`lib/invoice-service.ts`)**: Compiles formal PDF invoices using `jspdf`. It itemizes room charges, restaurant orders, miscellaneous fees, advance deposits, and payment methods into a branded PDF formatted as a base64 Data URI for immediate client printing or download.
* **Role-Based Access Control Module (`lib/roles.ts`)**: Defines role hierarchies (`SystemAdmin`, `Owner`, `Manager`, `Receptionist`, `Cooker`, `Cleaner`) and enforces administrative bounds (e.g. Managers cannot create Owner accounts; Owners cannot create System Admins).
* **Operational Audit & Notification Services (`lib/audit.ts`, `lib/notifications.ts`)**: Standardized utilities for persisting operational changes into `AuditLog` and dispatching targeted in-app alerts to individual staff or whole role groups.
* **Regulatory Compliance Subsystem (`lib/compliance/`)**: Enterprise regulatory framework implementing:
  * *`logger.ts`*: Implements strict 90-day retention policies (`expires_at = now + 90 days`), assigns UTC timestamps, and sanitizes sensitive input.
  * *`retention.ts`*: Evaluates expired records against active `ComplianceHold` legal locks; supports dry-run simulation and transactional purging.
  * *`archiver.ts`*: Consolidates daily logs into sealed JSONL archives stored in cold filesystem storage, computing an append-only SHA-256 hash chained to the previous day's archive digest.
  * *`sanitizer.ts`*: Strips sensitive PII and credential data before audit persistence.
  * *`auth.ts`*: Restricts compliance access strictly to Owners and logs all forensic inspection queries into `ComplianceAccessAudit`.

### 2.4 Data Access & ORM Layer
* **Prisma Client Singleton (`lib/prisma.ts`)**: Manages database client instantiation across serverless Next.js hot reloads.
* **Transaction Pooler Compatibility (Supavisor / PgBouncer)**: Programmatically inspects the runtime `DATABASE_URL` and appends `pgbouncer=true` to disable named prepared statements that are unsupported by transaction poolers, while retaining the direct database URL (`DIRECT_URL`) for CLI migrations.
* **Transient Error Recovery Engine (`withDatabaseRetry`)**: Wraps critical database queries in an exponential backoff loop, intercepting transient network dropped connections, pool timeouts (`P1001`, `P1008`, `P1017`, `P2024`), or serverless cold starts.
* **Schema Definition (`prisma/schema.prisma`)**: Defines all 25 models, 10 enums, explicit referential constraints, cascading delete behaviors, and relational indices.

### 2.5 Storage & Database Layer
* **Primary Relational Store (PostgreSQL via Supabase)**: Houses all transactional entities, foreign key constraints, unique indexes, and audit logs. Operates behind an explicit deny-by-default Row Level Security (RLS) posture (`supabase/migrations/20260826040000_explicit_api_denials.sql`) ensuring that Supabase public REST APIs are completely closed and all queries must originate through Prisma on the authenticated backend.
* **Cloud Document Store (Cloudinary)**: Private, cloud-hosted storage for scanned guest identification (passports, driver's licenses, and NICs) with strict MIME type checking (JPEG, PNG, WebP, PDF) and 5MB size limits. Falls back seamlessly to local storage (`public/uploads`) in offline development environments.
* **Cold Compliance Archive Storage (Local Filesystem Storage)**: Located at `storage/compliance/archives/`, preserving daily sealed `.jsonl` audit records with accompanying SHA-256 integrity verification chains.

---

## 3. Core Functionalities

The following table provides a comprehensive mapping of every major system component, its architectural layer, and its primary operational capabilities:

| Layer | Component / Module | Primary Responsibilities & Core Functionalities | Implementation Path |
| :--- | :--- | :--- | :--- |
| **Presentation** | Front Desk Portal | Real-time color-coded room status matrix grid; guest registration autocomplete lookup; check-in verification; room transfer execution; guest ID document upload; folio settlement modal. | `/app/(auth)/receptionist/page.tsx` |
| **Presentation** | Executive Dashboard | Interactive Recharts analytics displaying occupancy percentages, daily revenue splits (Room vs. Dining), today's notice counts, and Excel payroll export. | `/app/(auth)/dashboard/page.tsx`, `/app/(auth)/reports/page.tsx` |
| **Presentation** | Kitchen Display System | Real-time Kanban board for order status progression (*New* $\rightarrow$ *Preparing* $\rightarrow$ *Served*); instant menu item availability toggling to prevent out-of-stock ordering. | `/app/(auth)/kitchen/page.tsx` |
| **Presentation** | Housekeeping Board | Mobile-optimized task list showing prioritized dirty rooms; one-click action buttons to transition tasks (*In Progress* $\rightarrow$ *Done*) and update room status. | `/app/(auth)/cleaner/page.tsx` |
| **Presentation** | Compliance Center | Forensic search engine for audit events; date/severity/actor filtering; CSV/JSONL export triggers; legal preservation hold manager; daily archive SHA-256 integrity checks. | `/app/(auth)/compliance/page.tsx` |
| **Presentation** | Staff & Administration | Employee directory management; salary updates; account activation/deactivation; system admin emergency configuration. | `/app/(auth)/staff/page.tsx`, `/app/(auth)/system-admin/page.tsx` |
| **Gateway & Security** | Route Middleware | Intercepts HTTP requests; decodes session JWT; validates user roles against route guards; redirects unauthorized users to `/unassigned` or `/login`. | `middleware.ts` |
| **Gateway & Security** | NextAuth Provider | Authenticates staff credentials against salted Bcrypt hashes; attaches user role, staff ID, and department to the JWT session token; triggers automated clock-in. | `/app/api/auth/[...nextauth]/route.ts` |
| **Gateway & Security** | Booking API Endpoints | REST endpoints for booking creation, check-in validation, checkout settlement, room transfer execution, and advance deposit logging. | `/app/api/bookings/*` |
| **Gateway & Security** | Room & Rate Endpoints | CRUD operations for physical rooms and dynamic room pricing rules; emergency room cleaning flag triggers. | `/app/api/rooms/*`, `/app/api/rates/*` |
| **Gateway & Security** | Kitchen API Endpoints | Order lifecycle management; line-item order placement; menu catalog editing; dish availability toggles. | `/app/api/kitchen/*` |
| **Gateway & Security** | Cleaner API Endpoints | Fetches cleaner task queue; handles cleaning status transitions; triggers notifications to front desk upon room completion. | `/app/api/cleaner/*` |
| **Gateway & Security** | Upload API Handler | Validates file MIME types (PDF, JPEG, PNG, WebP) and size limits (5MB); uploads to Cloudinary folder `hotel_guest_documents` or local filesystem fallback. | `/app/api/upload/route.ts` |
| **Business Logic** | Checkout Service | Executes atomic checkout inside `prisma.$transaction`; settles bills; logs balance payments or refunds; shifts room to `Dirty`; load-balances cleaner allocation. | `lib/checkout-service.ts` |
| **Business Logic** | Dynamic Pricing Engine | Computes nightly room pricing factoring in seasonal rate overrides; calculates itemized stays; computes subtotals, discounts, taxes, and grand totals. | `lib/billing-logic.ts` |
| **Business Logic** | PDF Invoice Service | Generates formal, itemized guest invoices using `jspdf`; renders branding, stay details, food orders, and transaction reference numbers as base64 Data URIs. | `lib/invoice-service.ts` |
| **Business Logic** | Operational Audit Logger | Standardized action logger recording modified table names, record IDs, old JSON values, new JSON values, actor ID, and client IP addresses. | `lib/audit.ts` |
| **Business Logic** | Notification Dispatcher | Dispatches role-targeted or staff-specific notification records; powers the global header notification bell. | `lib/notifications.ts`, `components/notification-bell.tsx` |
| **Business Logic** | 90-Day Retention Engine | Enforces UTC event logging with 90-day expiration timestamps; evaluates records against active legal holds; executes transactional purges of expired data. | `lib/compliance/logger.ts`, `lib/compliance/retention.ts` |
| **Business Logic** | Daily Hash Archiver | Consolidates daily compliance logs into cold JSONL archives; computes SHA-256 hashes chained to previous archives to guarantee tamper-evidence. | `lib/compliance/archiver.ts` |
| **Data Access & ORM** | Prisma Client Instance | Central database client; injects runtime `pgbouncer=true` parameter for Supabase connection poolers; manages client lifecycle across serverless invocations. | `lib/prisma.ts` |
| **Data Access & ORM** | Retry Engine | Wraps idempotent reads in exponential backoff retry loops to prevent request failures during brief serverless pool exhaustions or disconnects. | `lib/prisma.ts` (`withDatabaseRetry`) |
| **Storage & DB** | PostgreSQL Core Tables | Persists relational data across 25 models (`Staff`, `Room`, `Guest`, `Booking`, `Bill`, `Payment`, `FoodOrder`, `MenuItem`, etc.) with cascading foreign keys and indexes. | `prisma/schema.prisma`, Supabase DB |
| **Storage & DB** | Cloudinary Document CDN | Private, authenticated cloud bucket storing high-resolution scans of guest identity cards and passports. | Cloudinary Storage CDN |
| **Storage & DB** | Local Archive Partition | Cold filesystem storage preserving immutable daily `.jsonl` audit archives for tamper-evident verification. | `storage/compliance/archives/` |
