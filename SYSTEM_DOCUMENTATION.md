# 🏨 Grand Plaza Hotel Management System (HMS) — Comprehensive System Documentation & Developer Guide

Welcome to the official documentation for the **Grand Plaza Hotel Management System (HMS)**. This document provides an in-depth architectural overview, database design specification, access control policy, portal-by-portal walkthrough, and step-by-step developer guides for this Next.js-based enterprise application.

---

## 📋 Table of Contents

- [1. Executive System Overview](#1-executive-system-overview)
- [2. Technology Stack & Directory Structure](#2-technology-stack--directory-structure)
- [3. Database Architecture & ER Diagram](#3-database-architecture--er-diagram)
- [4. Role-Based Access Control (RBAC) & Route Security](#4-role-based-access-control-rbac--route-security)
- [5. System Features & Portal-Specific Workflows](#5-system-features--portal-specific-workflows)
  - [5.1 Owner & Manager Portal](#51-owner--manager-portal)
  - [5.2 Receptionist Operations (Front Desk)](#52-receptionist-operations-front-desk)
  - [5.3 Kitchen Panel (Cooks)](#53-kitchen-panel-cooks)
  - [5.4 Housekeeping Portal (Cleaners)](#54-housekeeping-portal-cleaners)
- [6. Core Under-the-Hood Workflows](#6-core-under-the-hood-workflows)
  - [6.1 Automated Shift Clock-In](#61-automated-shift-clock-in)
  - [6.2 Reusable Audit Logging Engine](#62-reusable-audit-logging-engine)
  - [6.3 Load-Balanced Cleaner Assignment](#63-load-balanced-cleaner-assignment)
  - [6.4 Dynamic Room Rates Resolver](#64-dynamic-room-rates-resolver)
- [7. Getting Started & Setup Guide](#7-getting-started--setup-guide)

---

## 1. Executive System Overview

The **Grand Plaza HMS** is an internal, staff-only web portal designed to streamline all operational aspects of a boutique luxury hotel. The system enables real-time collaboration between hotel management, front desk receptionists, culinary staff, and the cleaning team. 

Key benefits of the system include:
* **Operational Efficiency**: Automated cleaner task assignments on guest checkout ensure minimal room turnaround times.
* **Financial Integrity**: A unified billing engine aggregates room stay charges, restaurant room-service tabs, and manual miscellaneous adjustments into a single PDF receipt.
* **Audit Transparency**: A centralized logging system records all actions performed by staff members (such as room status shifts, check-ins, or inventory restocks).

---

## 2. Technology Stack & Directory Structure

The system is built on a modern, highly performant TypeScript-driven stack:

* **Framework**: [Next.js 14+ (App Router)](https://nextjs.org/) for server-side rendering, dynamic routing, and API endpoints.
* **Database & ORM**: [PostgreSQL](https://www.postgresql.org/) database combined with [Prisma ORM](https://www.prisma.io/) for type-safe database queries.
* **Authentication**: [NextAuth.js](https://next-auth.js.org/) implementing credentials authentication.
* **Styling**: [Tailwind CSS](https://tailwindcss.com/) and [Radix UI / shadcn](https://ui.shadcn.com/) for a modern, responsive, fluid user interface.
* **Data Visualizations**: [Recharts](https://recharts.org/) for rich financial analytics and occupancy charting.
* **Utility Libraries**: `jspdf` (for PDF billing generation) and `xlsx` (for spreadsheet analytics exporting).

### Key Files Map

* **Security Middleware**: [`middleware.ts`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/middleware.ts) — Intercepts and validates role-based paths.
* **Database Configuration**: [`prisma/schema.prisma`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/prisma/schema.prisma) — Contains schemas for the 17 tables and enums.
* **Database Seeding**: [`prisma/seed.ts`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/prisma/seed.ts) — Seed definitions for testing roles, rooms, and menu items.
* **Audit Trails**: [`lib/audit.ts`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/lib/audit.ts) — Utility tracking user modifications.
* **Notifications helper**: [`lib/notifications.ts`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/lib/notifications.ts) — Broadcasts system notifications to specific departments.

---

## 3. Database Architecture & ER Diagram

The database utilizes **17 tables** with strict relationships to manage accounts, stays, payments, cleanings, notices, and inventory.

### Entity Relationship (ER) Diagram

```mermaid
erDiagram
    Staff ||--o{ PasswordResetToken : "has reset tokens"
    Staff ||--o{ Attendance : "logs attendance"
    Staff ||--o{ Payment : "processes payment"
    Staff ||--o{ Guest : "verifies guest ID"
    Staff ||--o{ CleaningTask : "assigned to task"
    Staff ||--o{ RoomRate : "creates rate"
    Staff ||--o{ Notice : "creates notice"
    Staff ||--o{ AuditLog : "triggers log"
    Staff ||--o{ Notification : "receives notification"

    Room ||--o{ Booking : "booked in"
    Room ||--o{ CleaningTask : "has cleaning tasks"

    Guest ||--o{ Booking : "makes booking"

    Booking ||--o{ Bill : "generates bill"
    Booking ||--o{ Payment : "has payments"
    Booking ||--o{ FoodOrder : "places food orders"

    FoodOrder ||--o{ OrderItem : "contains items"
    MenuItem ||--o{ OrderItem : "ordered as"

    Supplier ||--o{ Inventory : "supplies item"
```

### Database Enums Summary

| Enum Name | Allowed Values | Description |
| :--- | :--- | :--- |
| **`Role`** | `Owner`, `Manager`, `Receptionist`, `Cooker`, `Cleaner` | Enforces structural authorization. |
| **`RoomStatus`** | `Available`, `Occupied`, `Dirty`, `Cleaning_In_Progress`, `Cleaned` | Dictates what actions are valid for a room. |
| **`BookingStatus`**| `Reserved`, `Checked_In`, `Checked_Out`, `Cancelled` | Tracks the lifecycle of a reservation. |
| **`PaymentMethod`**| `cash`, `card`, `qr`, `transfer` | Logged payment channels. |
| **`PaymentStatus`**| `paid`, `partial`, `refunded`, `pending` | Invoice tracking status. |
| **`TaskStatus`** | `pending`, `assigned`, `in_progress`, `done` | Housekeeping queue status tracker. |
| **`FoodStatus`** | `placed`, `preparing`, `served`, `cancelled` | Kitchen board state transitions. |

---

## 4. Role-Based Access Control (RBAC) & Route Security

The application secures routes using a unified route matching setup in [`middleware.ts`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/middleware.ts).

### Route Access Control Matrix

| Path Pattern | Allowed Roles | System Behavior on Unauthorized Access |
| :--- | :--- | :--- |
| `/login` | *Unauthenticated only* | Redirects logged-in staff to their default portal homepage. |
| `/dashboard` | `Owner`, `Manager` | Redirects to default role dashboard (e.g. `/receptionist`). |
| `/staff/**` | `Owner`, `Manager`, `Receptionist` *(special case for attendance)* | Redirects unauthorized users to `/unassigned`. |
| `/rooms/**` | `Owner`, `Manager` | Redirects unauthorized users to `/unassigned`. |
| `/receptionist/**` | `Owner`, `Manager`, `Receptionist` | Redirects unauthorized users to `/unassigned`. |
| `/kitchen/**` | `Owner`, `Manager`, `Cooker` | Redirects unauthorized users to `/unassigned`. |
| `/cleaner/**` | `Owner`, `Manager`, `Cleaner` | Redirects unauthorized users to `/unassigned`. |
| `/reports/**` | `Owner`, `Manager` | Redirects unauthorized users to `/unassigned`. |
| `/inventory/**` | `Owner`, `Manager`, `Receptionist` | Redirects unauthorized users to `/unassigned`. |
| `/notices/**` | *All Authenticated Staff* | Redirects unauthenticated users to `/login`. |

> [!NOTE]
> If a staff account is created in the database but hasn't been assigned one of the 5 roles yet, or if their account is set to inactive (`is_active = false`), they will be restricted to the `/unassigned` fallback portal, which displays an authorization wait screen.

---

## 5. System Features & Portal-Specific Workflows

### 5.1 Owner & Manager Portal

Designed for administrative oversight, managers can run financial reviews and maintain inventory controls.

* **High-Level Dashboard**: A visual display powered by `Recharts` showing room occupancy statistics, real-time revenue breakdowns (Stay charges vs. Kitchen revenue), and today's notice counts.
* **Staff Member Directory**: Allows administrators to CRUD staff records, adjust salaries, change roles, and toggle user active states.
* **Attendance Logs & Exporter**: Accesses historical clock-in times and shift status logs. Features an Excel exporter (`xlsx`) to export logs for payroll.
* **Notice Bulletin Editor**: Allows posting company-wide updates to `/notices/page.tsx`, which broadcasts them to all employee dashboards.
* **System Configs & Rates Manager**: Managers can CRUD physical rooms and declare flexible room rates (like custom holiday multipliers).

---

### 5.2 Receptionist Operations (Front Desk)

The Front Desk portal serves as the main hub for checking in guests, registering billing actions, and keeping the hotel running.

* **Room Matrix Grid**: An interactive, filterable grid displaying all hotel rooms. Rooms are color-coded based on their current status:
  * <span style="color: #22c55e; font-weight: bold;">🟢 Available</span>: Triggers booking dialog forms.
  * <span style="color: #3b82f6; font-weight: bold;">🔵 Occupied</span>: Allows adding food orders, checking out, or changing stay details.
  * <span style="color: #ef4444; font-weight: bold;">🔴 Dirty</span>: Prompts an option to send an urgent cleaning notification to the cleaning crew.
  * <span style="color: #eab308; font-weight: bold;">🟡 Cleaning</span>: Displays which housekeeper is currently assigned to the room.
  * <span style="color: #06b6d4; font-weight: bold;">🔵 Cleaned</span>: Awaiting receptionist check-in verification or automatic reset to available.
* **Check-In Registration**: Connects a room to a Guest profile. Includes:
  * Searchable existing Guest registry (autocomplete lookup by phone/name).
  * Direct field inputs for new guests (Name, Address, Email, Phone, Passport/NIC ID documentation).
  * Secure Upload component storing scans of passports or IDs.
* **Checkout & Invoice Desk**: Prepares checkout invoices automatically:
  1. Room stay price calculations are computed automatically (`nights x dynamic_rate`).
  2. Kitchen tabs are summed and itemized.
  3. Receptionist can log other manual charges (laundry, damages) and input discounts.
  4. Once payment method is selected (Cash, Card, QR, Transfer), clicking "Finalize Checkout" generates a formal PDF receipt via `jspdf`, locks the booking, marks the room as `Dirty`, and initiates the cleaner auto-assignment routine.

---

### 5.3 Kitchen Panel (Cooks)

The Cooker interface is tailored for high-speed kitchen operations.

* **Kanban Order Screen**: Active room service orders flow through three distinct columns:
  1. **New Orders**: Displays the room number, ordered items, quantity, notes, and a timestamp showing how long the order has been waiting.
  2. **Preparing**: Displays orders currently on the stove, with buttons to mark them as served.
  3. **Served**: Displays daily logs of completed orders.
* **Menu Availability Manager**: Allows cooks to toggle items as "Available" or "Sold Out" instantly. Sold-out items are automatically hidden from the receptionist's ordering options to prevent order errors.

---

### 5.4 Housekeeping Portal (Cleaners)

Optimized for mobile devices, housekeepers can manage their schedules while moving around the hotel.

* **Assigned Cleaning Tasks Queue**: Shows a list of dirty rooms assigned to the cleaner by the automatic load-balancer. Includes details like priorities (e.g., VIP rooms get higher priority).
* **Task State Actions**: 
  * Clicking **"Start Cleaning"** updates the task status to `in_progress` and updates the room status in the receptionist grid to `Cleaning_In_Progress`.
  * Clicking **"Finish Cleaning"** flags the task as completed, resets the room to `Cleaned`, and sends a notification to the receptionist desk indicating that the room is ready for check-in.

---

## 6. Core Under-the-Hood Workflows

### 6.1 Automated Shift Clock-In
Upon successful authentication through NextAuth credentials validation, the application triggers a post-auth attendance hook.
1. The system checks the database for a `Clock-In` entry for the logging staff member dated for today.
2. If no record is found, it automatically creates a new row in the `Attendance` table with `status = "present"` and sets `clock_in = now()`.
3. It broadcasts a manager notification: *"Staff member [Username] logged in and is now on shift."*

---

### 6.2 Reusable Audit Logging Engine
The codebase enforces security and change tracking using a helper function defined in [`lib/audit.ts`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/lib/audit.ts). This utility records modifications to database records:

```typescript
import { prisma } from "./prisma";

export async function logAction(params: {
  staffId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  oldValue?: object | null;
  newValue?: object | null;
  ipAddress?: string;
}) {
  try {
    return await prisma.auditLog.create({
      data: {
        staff_id: params.staffId,
        action: params.action,
        target_type: params.targetType,
        target_id: params.targetId,
        old_value: params.oldValue ? JSON.parse(JSON.stringify(params.oldValue)) : undefined,
        new_value: params.newValue ? JSON.parse(JSON.stringify(params.newValue)) : undefined,
        ip_address: params.ipAddress,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}
```

---

### 6.3 Load-Balanced Cleaner Assignment
When a guest checks out, the backend endpoint `/api/bookings/[id]/checkout` triggers an automated task allocator:
1. It queries all active staff accounts with the role `Cleaner` who are clocked in today.
2. It aggregates their active cleaning task counts (tasks with status `pending` or `assigned` or `in_progress`).
3. The room is flagged as `Dirty` and a `CleaningTask` is created, assigned to the cleaner with the lightest workload. If no cleaners are online, the task defaults to `pending` (unassigned) for manual allocation by a Manager.

---

### 6.4 Dynamic Room Rates Resolver
Rather than relying on hardcoded room rates, room stay price calculation is handled dynamically:
1. Checks if a custom `RoomRate` modifier applies to the reservation timeframe (e.g., checking for active seasonal price overrides).
2. If custom modifiers exist and are active, it applies the seasonal rate.
3. If no overrides exist, the resolver falls back to the room's default pricing tier based on its room type.

---

## 7. Getting Started & Setup Guide

To run the Grand Plaza HMS locally, follow these steps:

### 1. Install Dependencies
Ensure you have Node.js 18+ and npm installed:
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
# Database connection URL for local PostgreSQL
DATABASE_URL="postgresql://postgres:<your_password>@localhost:5432/<your_db_name>?schema=public"

# NextAuth configuration
NEXTAUTH_SECRET="your_nextauth_secret_key"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Setup Database Schema
Push the Prisma schemas to your PostgreSQL server:
```bash
npx prisma db push
```

### 4. Seed the Database
Populate the database with sample inventory stock, rooms, menu configurations, and role-based test logins:
```bash
npx prisma db seed
```

### 5. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to access the portal.

---

### 🧪 Local Test Credentials

You can log in to the portal using these default credentials seeded during step 4:

| Role | Username | Password | Access / Portal Features |
|---|---|---|---|
| **Owner (Admin)** | `admin` | `adminpassword` | Full financial dashboards, staff CRUD, audit logs. |
| **Manager** | `manager1` | `managerpassword` | Employee management, notice bulletin, inventory restocks. |
| **Receptionist** | `reception1` | `receptionpassword` | Room status grids, check-in, menu ordering, checkout invoice PDF generation. |
| **Cooker** | `cook1` | `cookpassword` | Kitchen panel, order prep controls, menu availability. |
| **Cleaner** | `cleaner1` | `cleanerpassword` | Mobile dashboard, cleaning queue updates. |

---

> [!TIP]
> For production deployment details, read the deployment guidelines in [Next.js Deployment Docs](https://nextjs.org/docs/app/building-your-application/deploying). Check out the database schemas in [`prisma/schema.prisma`](file:///d:/Documents/Programming/AI%20works/hotel%20management%20system/prisma/schema.prisma) for query details.
