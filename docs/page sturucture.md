# Hotel Management System — Pages & Folder Structure (Next.js App Router)

Since we are utilizing Next.js App Router, the project structure is designed with **Route Groups** `(groups)` to handle role-based layouts, route protection, and clean modular structures.

---

## 1. Project Directory Structure

```
├── app/
│   ├── layout.tsx                   # Global Root Layout (Fonts, Context, Notification Polling)
│   ├── page.tsx                     # Landing page redirects to /login or /dashboard
│   ├── login/
│   │   └── page.tsx                 # Staff authentication page (Username/Password credentials)
│   │
│   ├── (auth)/                      # Group for all authenticated pages
│   │   ├── layout.tsx               # Auth Layout (Navbar, Role-restricted menus, Attendance widget)
│   │   ├── unassigned/
│   │   │   └── page.tsx             # Fallback page if user has no matching role
│   │   │
│   │   ├── dashboard/               # Manager & Owner Dashboard
│   │   │   └── page.tsx             # High-level overview: occupancy, revenue, alert stats
│   │   │
│   │   ├── receptionist/            # Receptionist Operations
│   │   │   ├── page.tsx             # Interactive room status grid
│   │   │   ├── bookings/
│   │   │   │   ├── page.tsx         # Bookings list (current, upcoming)
│   │   │   │   └── new/
│   │   │   │       └── page.tsx     # Check-in & booking creation form
│   │   │   ├── guests/
│   │   │   │   ├── page.tsx         # Guest register & search
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx     # Guest profile & uploaded ID doc verification
│   │   │   └── billing/
│   │   │       └── [id]/
│   │   │           └── page.tsx     # Checkout, consolidated invoice generator, payment collector
│   │   │
│   │   ├── staff/                   # Manager-only Staff CRUD
│   │   │   ├── page.tsx             # Staff table, role management
│   │   │   └── attendance/
│   │   │       └── page.tsx         # Attendance logs & CSV sheet exporter
│   │   │
│   │   ├── rooms/                   # Room Admin Configuration
│   │   │   ├── page.tsx             # Room manager CRUD (amenities, floor plan)
│   │   │   └── rates/
│   │   │       └── page.tsx         # Room rates & seasonal price manager
│   │   │
│   │   ├── cleaner/                 # Cleaner Dashboard
│   │   │   └── page.tsx             # Cleaner queue view: assigned tasks, progress toggle
│   │   │
│   │   ├── kitchen/                 # Kitchen Board (Cooks)
│   │   │   ├── page.tsx             # Active food orders board (placed -> preparing -> served)
│   │   │   └── menu/
│   │   │       └── page.tsx         # Food menu editor
│   │   │
│   │   ├── inventory/               # Inventory & Supplier management
│   │   │   └── page.tsx             # Stock list, suppliers catalog, restock form
│   │   │
│   │   ├── reports/                 # Reporting & Analysis
│   │   │   └── page.tsx             # Charts (Recharts) & excel/pdf report downloaders
│   │   │
│   │   └── notices/                 # Notice Board
│   │       └── page.tsx             # Staff bulletin board
│   │
│   └── api/                         # Backend APIs (Route Handlers)
│       ├── auth/
│       │   └── [...nextauth]/       # NextAuth API configuration
│       ├── notifications/
│       │   ├── route.tsx            # Fetch unread notifications
│       │   └── [id]/route.tsx       # Mark notification as read
│       ├── guests/
│       │   └── upload-id/route.tsx  # Document upload secure endpoint
│       ├── bookings/
│       │   ├── route.tsx            # CRUD bookings
│       │   └── [id]/checkout/       # Bill aggregation, payment processor, cleaner task queue route
│       ├── tasks/
│       │   └── route.tsx            # Cleaning task status update triggers
│       └── food-orders/
│           └── route.tsx            # Kitchen order updates
│
├── components/                      # Shared reusable UI elements
│   ├── ui/                          # Radix / shadcn components (button, dialog, select, etc.)
│   ├── navbar.tsx                   # Sidebar navigation menu (dynamically rendered by role)
│   ├── notification-bell.tsx        # Top banner component doing 30s polling
│   └── attendance-banner.tsx        # Widget showing Clock-in time & current shift status
│
├── lib/                             # Shared business logic
│   ├── prisma.ts                    # Prisma client singleton
│   ├── audit.ts                     # Audit log service
│   ├── notifications.ts             # Notification helper
│   └── pricing.ts                   # Dynamic room pricing resolver
```

---

## 2. Route Access Control List

A customized Next.js `middleware.ts` will intercept requests and redirect staff to their relevant pages if they attempt to access folders outside their department authorizations.

| Route Pattern | Allowed Roles | Redirect destination on failure |
|---|---|---|
| `/login` | Unauthenticated only | `/dashboard` (if logged in) |
| `/dashboard` | Manager, Owner | `/receptionist` (or other default role home page) |
| `/staff/**` | Manager, Owner | `/unassigned` |
| `/rooms/**` | Manager, Owner | `/unassigned` |
| `/reports/**` | Manager, Owner | `/unassigned` |
| `/inventory/**` | Manager, Owner, Receptionist | `/unassigned` |
| `/receptionist/**` | Receptionist, Manager, Owner | `/unassigned` |
| `/cleaner/**` | Cleaner, Manager, Owner | `/unassigned` |
| `/kitchen/**` | Cooker, Manager, Owner | `/unassigned` |
| `/notices/**` | All Authenticated Staff | `/login` |

---

## 3. Core Page Content Overview

### 3.1 Receptionist Dashboard (`/receptionist`)
- **Top Bar**: Fast lookup filters (Floor selection, Room Status filter, Search room number).
- **Matrix View**: Grid displaying every room. Inside each card:
  - Room Number + Room Type (e.g. "Suite 204")
  - Colored badge representing status.
  - Quick action contextual triggers:
    - *Available*: Open booking window.
    - *Occupied*: View guest, place food order, or check out.
    - *Dirty*: Trigger urgent cleaning alert.
    - *Cleaning*: Cleaner assigned details.

### 3.2 Booking Form (`/receptionist/bookings/new`)
- Form asking for: Check-in, Check-out dates.
- Guest search field (if existing) OR fields to input new guest: Name, Phone, Passport/ID type, ID upload handler.
- Dropdown showing only **Available** rooms that match chosen criteria. Calculates total price live as dates are changed based on the dynamic rates table.

### 3.3 Checkout Desk (`/receptionist/billing/[id]`)
- Shows checkout slip summary:
  - **Room details**: Nights stayed × resolved price.
  - **Food Tab**: List of food orders with dates, item names, and individual prices (auto-summed).
  - **Other Fees**: Add-ons input field (laundry, damages, etc.).
- Payment input: Selector for Payment Method (Cash, Card, QR, Transfer).
- Invoice Generation Button triggers `jspdf` template, downloads PDF, closes booking, sets room to `dirty`, triggers cleaner task assignment, and registers the transaction in the database.

### 3.4 Cleaner Queue (`/cleaner`)
- Stripped-down mobile-friendly workspace dashboard.
- Lists assigned cleaning tasks:
  - Room number, current state (`assigned`, `in_progress`).
  - Action buttons: "Start Cleaning" (sets task status to `in_progress`, room to `Cleaning_In_Progress`) and "Finish Cleaning" (deletes/completes task, sets room status to `Cleaned`, creates receptionist alert notification).

### 3.5 Cooker Board (`/kitchen`)
- Orders screen divided into 3 kanban-style panels:
  - **New Orders (Placed)**: Displays table/room number, items list, order timestamp. Action button: "Start Cooking".
  - **Preparing**: Action button: "Mark as Served".
  - **Completed (Served Today)**: Daily history list.
- A secondary view manages menu items toggling availability check-boxes.
