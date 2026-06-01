# Implementation Plan: Hotel Management System (Next.js + PostgreSQL + Prisma)

This implementation plan outlines the steps required to develop the staff-only **Hotel Management System**. 

---

## Phase 1: Project Setup & Database Initialization

### 1.1 Project Scaffolding
Initialize a new Next.js project with Tailwind CSS and TypeScript:
```bash
npx create-next-app@latest ./ --typescript --tailwind --eslint --app --src-dir=false
```
Install core dependencies:
- **ORM & DB**: `prisma`, `@prisma/client`
- **Authentication**: `next-auth`, `bcryptjs`, `@types/bcryptjs`
- **Form & Validation**: `zod`, `react-hook-form`, `@hookform/resolvers`
- **UI Components**: `lucide-react`, `recharts`, `clsx`, `tailwind-merge`
- **File Upload**: `cloudinary` or `@supabase/supabase-js` (for guest ID files)
- **Utilities**: `date-fns`, `xlsx`, `jspdf`

Initialize Prisma:
```bash
npx prisma init
```

### 1.2 Database Schema (Prisma)
Create the Prisma schema in `prisma/schema.prisma` with the 17 tables defined in our design:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  Owner
  Manager
  Receptionist
  Cooker
  Cleaner
}

enum RoomStatus {
  Available
  Occupied
  Dirty
  Cleaning_In_Progress
  Cleaned
}

enum BookingStatus {
  Reserved
  Checked_In
  Checked_Out
  Cancelled
}

enum PaymentMethod {
  cash
  card
  qr
  transfer
}

enum PaymentStatus {
  paid
  partial
  refunded
  pending
}

enum TaskStatus {
  pending
  assigned
  in_progress
  done
}

enum FoodStatus {
  placed
  preparing
  served
  cancelled
}

model Staff {
  staff_id      String       @id
  username      String       @unique
  password_hash String
  role          Role
  first_name    String
  last_name     String
  hire_date     DateTime     @default(now())
  department    String
  contact_number String
  email         String       @unique
  salary        Float
  is_active     Boolean      @default(true)
  
  attendance    Attendance[]
  processed_payments Payment[]
  verified_guests    Guest[]     @relation("VerifiedBy")
  assigned_tasks     CleaningTask[] @relation("AssignedTo")
  created_rates      RoomRate[]
  created_notices    Notice[]
  audit_logs         AuditLog[]
  notifications      Notification[]
  reset_tokens       PasswordResetToken[]
}

model PasswordResetToken {
  token_id   String   @id @default(uuid())
  staff_id   String
  token_hash String
  expires_at DateTime
  used       Boolean  @default(false)
  staff      Staff    @relation(fields: [staff_id], references: [staff_id], onDelete: Cascade)
}

model Attendance {
  att_id     String   @id @default(uuid())
  staff_id   String
  date       DateTime @db.Date
  status     String   // "present", "absent", "late"
  clock_in   DateTime @default(now())
  clock_out  DateTime?
  
  staff      Staff    @relation(fields: [staff_id], references: [staff_id], onDelete: Cascade)
}

model Room {
  room_id       String     @id @default(uuid())
  room_number   String     @unique
  room_type     String
  floor         Int
  status        RoomStatus @default(Available)
  amenities     String[]
  
  bookings      Booking[]
  cleaning_tasks CleaningTask[]
}

model RoomRate {
  rate_id    String    @id @default(uuid())
  room_type  String
  rate_name  String
  price      Float
  start_date DateTime? @db.Date
  end_date   DateTime? @db.Date
  is_active  Boolean   @default(true)
  created_by String
  created_at DateTime  @default(now())
  
  staff      Staff     @relation(fields: [created_by], references: [staff_id])
}

model Guest {
  guest_id    String   @id @default(uuid())
  name        String
  phone       String
  email       String?
  address     String?
  id_type     String?  // 'NIC', 'Passport', 'License'
  id_number   String?
  id_doc_url  String?  // Private cloud storage URL
  id_verified Boolean  @default(false)
  verified_by String?
  
  verifier    Staff?   @relation("VerifiedBy", fields: [verified_by], references: [staff_id])
  bookings    Booking[]
}

model Booking {
  booking_id   String        @id @default(uuid())
  guest_id     String
  room_id      String
  check_in     DateTime
  check_out    DateTime
  status       BookingStatus @default(Reserved)
  created_at   DateTime      @default(now())
  
  guest        Guest         @relation(fields: [guest_id], references: [guest_id])
  room         Room          @relation(fields: [room_id], references: [room_id])
  food_orders  FoodOrder[]
  payments     Payment[]
  bills        Bill[]
}

model Bill {
  bill_id       String   @id @default(uuid())
  booking_id    String
  room_charges  Float    @default(0)
  food_charges  Float    @default(0)
  other_charges Float    @default(0)
  discount      Float    @default(0)
  tax           Float    @default(0)
  total_amount  Float
  status        String   @default("open") // 'open', 'finalized', 'paid'
  generated_at  DateTime @default(now())
  finalized_at  DateTime?
  
  booking       Booking  @relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)
}

model Payment {
  payment_id    String        @id @default(uuid())
  booking_id    String
  amount        Float
  method        PaymentMethod
  reference_no  String?
  status        PaymentStatus @default(paid)
  refund_amount Float         @default(0)
  refund_reason String?
  processed_by  String
  paid_at       DateTime      @default(now())
  updated_at    DateTime      @default(now())
  
  booking       Booking       @relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)
  cashier       Staff         @relation(fields: [processed_by], references: [staff_id])
}

model FoodOrder {
  order_id   String     @id @default(uuid())
  booking_id String
  total      Float
  status     FoodStatus @default(placed)
  placed_at  DateTime   @default(now())
  
  booking    Booking    @relation(fields: [booking_id], references: [booking_id], onDelete: Cascade)
  items      OrderItem[]
}

model MenuItem {
  item_id   String      @id @default(uuid())
  name      String
  category  String
  price     Float
  available Boolean     @default(true)
  
  order_items OrderItem[]
}

model OrderItem {
  order_item_id String   @id @default(uuid())
  order_id      String
  item_id       String
  quantity      Int
  price         Float    // Captured at time of order
  
  order         FoodOrder @relation(fields: [order_id], references: [order_id], onDelete: Cascade)
  menu_item     MenuItem  @relation(fields: [item_id], references: [item_id])
}

model CleaningTask {
  task_id      String     @id @default(uuid())
  room_id      String
  assigned_to  String?
  status       TaskStatus @default(pending)
  priority     Int        @default(1)
  notes        String?
  assigned_at  DateTime?
  started_at   DateTime?
  completed_at DateTime?
  created_at   DateTime   @default(now())
  
  room         Room       @relation(fields: [room_id], references: [room_id])
  cleaner      Staff?     @relation("AssignedTo", fields: [assigned_to], references: [staff_id])
}

model Inventory {
  item_id       String   @id @default(uuid())
  name          String
  stock_qty     Int
  reorder_level Int
  supplier_id   String
  
  supplier      Supplier @relation(fields: [supplier_id], references: [supplier_id])
}

model Supplier {
  supplier_id String     @id @default(uuid())
  name        String
  contact     String
  inventory   Inventory[]
}

model Notice {
  notice_id  String   @id @default(uuid())
  title      String
  body       String
  created_by String
  created_at DateTime @default(now())
  
  creator    Staff    @relation(fields: [created_by], references: [staff_id])
}

model Notification {
  notif_id    String   @id @default(uuid())
  recipient   String?  // Null means broadcast to all staff
  role_target String?  // Target specific roles e.g. "Cleaner"
  type        String
  title       String
  message     String
  is_read     Boolean  @default(false)
  link        String?
  created_at  DateTime @default(now())
  
  staff       Staff?   @relation(fields: [recipient], references: [staff_id])
}

model AuditLog {
  log_id      String   @id @default(uuid())
  staff_id    String
  action      String
  target_type String?
  target_id   String?
  old_value   Json?
  new_value   Json?
  ip_address  String?
  created_at  DateTime @default(now())
  
  staff       Staff    @relation(fields: [staff_id], references: [staff_id])
}
```

---

## Phase 2: Authentication, Layout, & Audit Logging

### 2.1 NextAuth Setup
Implement CredentialsProvider in `app/api/auth/[...nextauth]/route.ts`:
- Validate credentials against `Staff` table.
- Use `bcryptjs.compare` to verify password hashes.
- Retrieve JWT token and include `role` and `staff_id` in session context.
- **Auto-attendance trigger**: Upon successful authentication, check if there is an attendance record for `today`. If not, write an `Attendance` record with status `present`, set `clock_in` to the current timestamp, and create a system notification.

### 2.2 Reusable Audit Logging Engine
Write a utility in `lib/audit.ts` to log any system state modification:
```ts
import { prisma } from './prisma';

export async function logAction(params: {
  staffId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  oldValue?: object;
  newValue?: object;
  ipAddress?: string;
}) {
  return await prisma.auditLog.create({
    data: {
      staff_id: params.staffId,
      action: params.action,
      target_type: params.targetType,
      target_id: params.targetId,
      old_value: params.oldValue as any,
      new_value: params.newValue as any,
      ip_address: params.ipAddress,
    },
  });
}
```

---

## Phase 3: Core Dashboards & Module Implementation

### 3.1 Room Management & Room Rates
- **UI View**: Interactive Floor Grid displaying all rooms and color-coded status badges reflecting the 5 room states (`Available`, `Occupied`, `Dirty`, `Cleaning_In_Progress`, `Cleaned`).
- **Rate Engine**: API endpoint `/api/rooms/rates` for assigning specific prices to room types dynamically. Include seasonal logic when fetching rates.

### 3.2 Guest & Document verification
- **Guest Registration**: Receptionist inserts guest details. Includes an upload input for scanned IDs.
- **ID Upload Handler**: API path uploading document payload to a private cloud container (e.g. Cloudinary Authenticated access), obtaining a URL and updating the `Guest` row.

### 3.3 Bookings & Checkout billing Consolidation (Fix 8)
- **Check-in**: Bind rooms, verify identity, change room status to `Occupied`.
- **Checkout Action `/api/bookings/[id]/checkout`**:
  1. Count check-in/out date difference. Resolve rate from pricing table.
  2. Aggregates all `FoodOrder` amounts assigned to the `booking_id`.
  3. Create an entries transaction creating a consolidated invoice in `Bill`.
  4. Transition Room to `Dirty` and auto-assign cleaner.

---

## Phase 4: Cleaner Operations & Food Orders

### 4.1 Cleaning Task queue (Fix 7)
- **Auto-assignment logic**: At checkout, query the database for the active cleaner with the fewest pending/assigned cleaning tasks and link them to the newly generated `CleaningTask`.
- **Cleaner Portal**: A tailored view `/cleaner/dashboard` listing tasks assigned specifically to the authenticated cleaner. Allows marking tasks as `in_progress` or `done` which resets room state to `Cleaned` and triggers notification back to Receptionists.

### 4.2 Food Orders & Menu Admin
- **Kitchen view**: Cooks view orders placed by receptionists (which list a corresponding active `booking_id`). Status progresses from `placed` → `preparing` → `served`.
- **Billing integration**: Total price of served food items is added to the active booking, consolidating onto the final invoice upon guest checkout.

---

## Phase 5: Notification polling & Reports

### 5.1 Real-time Notifications
- Implement `/api/notifications/unread` endpoint matching current user's role or identifier.
- Add polling inside `app/layout.tsx` running every 30s to update the notification counter.

### 5.2 Analytics & Exports
- Use **Recharts** to populate dashboard stats: occupancy rates, daily revenue, and attendance metrics.
- Implement spreadsheet export via `xlsx` and invoice rendering on checkout via `jspdf`.
