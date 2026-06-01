# 🚀 Step-by-Step Developer Prompts: Hotel Management System

This document contains a structured set of prompts designed for code-generation assistants to build the Next.js, Prisma, and PostgreSQL Hotel Management System piece-by-piece.

---

### Prompt 1 — Architecture + Requirements (Master Prompt)
```markdown
You are an expert full-stack developer. We are building a staff-only internal Hotel Management System (HMS) using Next.js 14+ (App Router), TypeScript, Tailwind CSS, shadcn/ui, Prisma, and PostgreSQL.

Task: Initialize and scaffold the application.
1. Run the Next.js initialization command in the current directory:
   npx create-next-app@latest ./ --typescript --tailwind --eslint --app --src-dir=false --use-npm
2. Install the following libraries:
   npm install @prisma/client next-auth bcryptjs lucide-react recharts clsx tailwind-merge zod react-hook-form @hookform/resolvers date-fns xlsx jspdf cloudinary
   npm install -D prisma @types/bcryptjs @types/node
3. Initialize Prisma configuration:
   npx prisma init
4. Configure database connection environment variable in `.env`.
5. Set up Tailwind configuration and global styles in `app/globals.css`. Ensure we have standard base fonts (like Inter or Outfit) and clean color tokens matching a professional dark/light UI palette.
6. Verify everything builds cleanly with `npm run build`.
```

---

### Prompt 2 — Database Schema & Database Seeding
```markdown
We need to implement the database layer using Prisma.

Task: Configure Prisma schema and write a database seed script.
1. Define the following enums in `prisma/schema.prisma`:
   - `Role` (Owner, Manager, Receptionist, Cooker, Cleaner)
   - `RoomStatus` (Available, Occupied, Dirty, Cleaning_In_Progress, Cleaned)
   - `BookingStatus` (Reserved, Checked_In, Checked_Out, Cancelled)
   - `PaymentMethod` (cash, card, qr, transfer)
   - `PaymentStatus` (paid, partial, refunded, pending)
   - `TaskStatus` (pending, assigned, in_progress, done)
   - `FoodStatus` (placed, preparing, served, cancelled)
2. Add the corresponding 17 models defined in the database architecture documentation:
   - Staff, PasswordResetToken, Attendance, Room, RoomRate, Guest, Booking, Bill, Payment, FoodOrder, MenuItem, OrderItem, CleaningTask, Inventory, Supplier, Notice, Notification, AuditLog.
3. Generate the Prisma client:
   npx prisma generate
4. Write a seeding script in `prisma/seed.ts` that creates:
   - Default administrator account (username: admin, role: Owner, password: hashed with bcrypt)
   - Sample staff for each role: Receptionist, Cooker, Cleaner, Manager
   - 10 Rooms across 2 floors with varying types (standard, deluxe, suite) and base rates
   - Standard food items in MenuItem table (e.g. coffee, club sandwich, pasta)
   - A few supplier records
5. Configure the seed command in `package.json` (`"prisma": { "seed": "ts-node prisma/seed.ts" }`) and run it.
```

---

### Prompt 3 — Authentication & Role-Based Middleware
```markdown
We need to secure our staff-only HMS using NextAuth.js credentials provider.

Task: Build auth, role routes protection, and automated attendance logging.
1. Implement the NextAuth API handler at `app/api/auth/[...nextauth]/route.ts`. Use the CredentialsProvider to validate credentials (username/password) against the `Staff` table. Retrieve passwords, compare hashes using `bcryptjs.compare`, and return user objects.
2. In the NextAuth callbacks:
   - Add `role`, `staff_id`, and `department` to the JWT token.
   - Forward these properties from the token to the session object.
3. **Auto-Attendance Marking**: During the authorization check or immediately upon login success, check if an `Attendance` record exists for the staff user for the current date (`db.Date`). If not:
   - Insert a new `Attendance` record with status "present" and set `clock_in` to the current timestamp.
   - Send a notification to the manager.
4. Implement `middleware.ts` in the project root to intercept page requests and redirect users based on their role permissions:
   - `/staff/**`, `/rooms/**`, `/reports/**` require Manager or Owner.
   - `/receptionist/**` requires Receptionist, Manager, or Owner.
   - `/cleaner/**` requires Cleaner, Manager, or Owner.
   - `/kitchen/**` requires Cooker, Manager, or Owner.
   - Unauthorized attempts redirect to `/unassigned` fallback page.
```

---

### Prompt 4 — Core Layout & Global Helpers
```markdown
Let's build the global layout layout wrapping protected routes.

Task: Implement Sidebar layout, Notification Bell, and global helpers.
1. Create a layout page at `app/(auth)/layout.tsx` incorporating:
   - Collapsible navigation sidebar. Read the current user's session role and display only authorized links.
   - Top navbar displaying current user's info, profile avatar, and an "Attendance widget" indicating today's Clock-in time.
2. Build the top navbar's **Notification Bell component** (`components/notification-bell.tsx`):
   - Polls `/api/notifications/unread` every 30 seconds.
   - Displays unread badge counts.
   - Opens a dropdown listing notifications (with a link to click and a "mark as read" API trigger).
3. Implement `lib/audit.ts` to log any model mutation details to `AuditLog` table:
   - Create `logAction(params: { staffId, action, targetType, targetId, oldValue, newValue })` helper.
4. Implement `lib/notifications.ts` to create records inside `Notification` table:
   - Create `createNotification(params: { recipientId?, roleTarget?, type, title, message, link? })`.
```

---

### Prompt 5 — Room Grid & Rate Manager
```markdown
Task: Implement Room admin dashboard and the receptionist room status grid.
1. Create Manager room manager views at `/rooms/page.tsx` allowing Owners/Managers to CRUD rooms (add room numbers, assign floors, room types, and amenities).
2. Create Room Rates manager at `/rooms/rates/page.tsx` to set up base prices and date-dependent seasonal rate modifiers.
3. Build the Receptionist room dashboard grid at `/receptionist/page.tsx`:
   - Filter bar: Filter by Floor, Room Status (Available, Occupied, Dirty, Cleaning, Cleaned), Room Type, or search room numbers.
   - Room Matrix: A responsive grid layout of cards. Each card displays the room number, type, floor, status colored badge.
   - Quick action dropdowns based on room state:
     - Available -> "Register Check-in"
     - Occupied -> "Service Order" or "Process Checkout"
     - Dirty -> "Mark cleaning urgent"
```

---

### Prompt 6 — Guest Directory & Booking Registration
```markdown
Task: Create Guest Register and Booking engine.
1. Build Guest Register at `/receptionist/guests/page.tsx`:
   - Searchable table list of guests.
   - Form to add new guests (Name, Phone, Email, Address, ID Type e.g., NIC/Passport, ID number).
   - Document Upload component: Uploads scanned image of document, calls Cloudinary endpoint, and stores returned secure URL in `guests.id_doc_url`.
2. Build Booking creation form at `/receptionist/bookings/new/page.tsx`:
   - Autocomplete guest finder (search by name/phone) with a quick button to add a new guest inline.
   - Check-in and Check-out date pickers.
   - Filterable room selection list (shows only rooms in `Available` status).
   - Real-time pricing preview: Resolves the dynamic rate for selected dates/types and displays the total nightly stay cost.
   - Form submission changes room status to `Occupied` and logs booking audit details.
```

---

### Prompt 7 — Checkout Desk & Consolidated Billing
```markdown
Task: Build Checkout operations, aggregate payments, and auto-assign cleaner tasks.
1. Create Checkout billing page at `/receptionist/billing/[id]/page.tsx` (using the booking ID):
   - Display booking stay summary: room number, guest name, total nights stayed, resolved nightly rates, and calculated room charges.
   - Aggregate all active food orders associated with this booking and display itemized order charges.
   - Input fields for other charges (e.g. laundry, damages, or minibar) and discount inputs.
   - Display a real-time grand total summary.
2. Add "Process Checkout Payment" form:
   - Payment method selector: Cash, Card, QR, Bank Transfer.
   - Field for transaction reference receipt numbers.
   - Button to trigger payment transaction.
3. Create API handler `POST /api/bookings/[id]/checkout` executing a transaction:
   - Save consolidated `Bill` record.
   - Save `Payment` transaction.
   - Change booking status to `Checked_Out`.
   - Change room status to `Dirty`.
   - **Trigger auto-cleaner assignment**: Find the cleaner with the fewest active tasks and create a `CleaningTask` assigned to them.
   - Generate a PDF invoice using `jspdf` containing all booking, food order, and payment details for download.
```

---

### Prompt 8 — Cleaner Queue Workspace
```markdown
Task: Build the Cleaner portal workspace.
1. Build the cleaner viewport at `/cleaner/page.tsx`:
   - Optimized for mobile/tablet screens.
   - Displays list of `CleaningTask` records assigned to the logged-in cleaner.
   - Display flags showing task priorities (VIP Checkout, Standard Dirty, etc.).
   - Action controls on task cards:
     - Click "Start Task" -> Changes task status to `in_progress`, updates Room status to `Cleaning_In_Progress`.
     - Click "Finish Task" -> Sets task status to `done`, sets `completed_at`, changes Room status to `Cleaned`.
2. Cleaned status updates should auto-dispatch notification:
   - Creates notification targeted at Receptionists: "Room [X] is ready for check-in".
   - Room is automatically reset from `Cleaned` -> `Available` when receptionist confirms or booking check-in initiates.
```

---

### Prompt 9 — Kitchen Kanban Board & Menu Manager
```markdown
Task: Build Cooker portal features.
1. Build the Kitchen order board view at `/kitchen/page.tsx`:
   - Kanban-style columns: "New Orders (Placed)", "Preparing", and "Served Today".
   - Cards in the grid list room numbers, items, quantities, and order times.
   - Control buttons:
     - Placed Card -> Click "Begin Preparation" -> status changes to `preparing`.
     - Preparing Card -> Click "Mark as Served" -> status changes to `served`.
2. Build Menu Manager page at `/kitchen/menu/page.tsx`:
   - CRUD food catalog database (name, category, price).
   - Status toggle button: "Available / Sold Out" to control MenuItem visibility on receptionist ordering form.
```

---

### Prompt 10 — Inventory Stock Manager & Bulletin notices
```markdown
Task: Build stock controllers and notices bulletin.
1. Build Inventory manager dashboard at `/inventory/page.tsx`:
   - Table of items in stock showing quantities and reorder safety levels.
   - Form to record restock entries (with supplier reference link).
   - **Low Stock Trigger**: If `stock_qty <= reorder_level`, trigger a warning notification to Managers/Owners.
2. Build Notice board page at `/notices/page.tsx`:
   - Central bulletin board visible to all staff.
   - Forms (restricted to Managers/Owners) to publish notices.
   - Display a list of notices sorted by creation timestamp.
```

---

### Prompt 11 — Analytics, Reports, & Spreadsheet Exports
```markdown
Task: Implement Manager reporting modules.
1. Build the dashboard charts page at `/reports/page.tsx`:
   - Occupancy analytics (occupancy rate percentages over 7/30 days).
   - Revenue streams (charts showing room billing revenue vs. food sales over time using Recharts).
   - Staff attendance sheets overview.
2. Excel sheet exporter:
   - "Export Attendance" button generating excel spreadsheet downloads of monthly clock logs using `xlsx` library.
   - "Export Transactions" button exporting invoice transaction records.
3. Validate overall project compilation, execute database migrations check, run `npm run build`, and confirm pages open without errors.
```
