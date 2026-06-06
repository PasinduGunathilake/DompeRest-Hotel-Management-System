# Database Structure - Grand Plaza HMS

This document details the database schema, models, enums, and relationships implemented in the Grand Plaza Hotel Management System, powered by PostgreSQL and Prisma.

## Entity Relationship (ER) Diagram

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

---

## Enums

### 1. `Role`
Defines authorization level and department of the hotel staff.
* `Owner`
* `Manager`
* `Receptionist`
* `Cooker`
* `Cleaner`

### 2. `RoomStatus`
Current operational state of a room.
* `Available`
* `Occupied`
* `Dirty`
* `Cleaning_In_Progress`
* `Cleaned`

### 3. `BookingStatus`
State of guest stay reservation.
* `Reserved`
* `Checked_In`
* `Checked_Out`
* `Cancelled`

### 4. `PaymentMethod`
Supported payment types.
* `cash`
* `card`
* `qr`
* `transfer`

### 5. `PaymentStatus`
Invoice payment states.
* `paid`
* `partial`
* `refunded`
* `pending`

### 6. `TaskStatus`
Housekeeping task status.
* `pending`
* `assigned`
* `in_progress`
* `done`

### 7. `FoodStatus`
Kitchen order progress tracking.
* `placed`
* `preparing`
* `served`
* `cancelled`

---

## Core Models

### `Staff`
Holds credentials, profile metadata, salary info, and department of hotel staff.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `staff_id` | `String` | `@id` | Primary Key |
| `username` | `String` | `@unique` | Login handle |
| `password_hash` | `String` | | Hashed password credentials |
| `role` | `Role` | | System role enum |
| `first_name` | `String` | | First name |
| `last_name` | `String` | | Last name |
| `hire_date` | `DateTime` | `@default(now())` | Employment start |
| `department` | `String` | | Assigned department |
| `contact_number`| `String` | | Phone number |
| `email` | `String` | `@unique` | Corporate email |
| `salary` | `Float` | | Base salary |
| `is_active` | `Boolean` | `@default(true)` | Active status toggler |

---

### `Room`
Physical rooms available in the hotel.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `room_id` | `String` | `@id` | Primary Key |
| `room_number` | `String` | `@unique` | Room number (e.g. "101") |
| `room_type` | `String` | | Category (e.g. "Deluxe", "Standard") |
| `floor` | `Int` | | Floor level |
| `status` | `RoomStatus`| `@default(Available)` | Operational status |
| `amenities` | `String[]` | | List of perks (e.g. "AC", "WiFi") |

---

### `Guest`
Hotel client profile records.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `guest_id` | `String` | `@id` | Primary Key |
| `name` | `String` | | Full name |
| `phone` | `String` | | Contact phone number |
| `email` | `String?` | | Optional email |
| `address` | `String?` | | Combined address string |
| `id_type` | `String?` | | Identification type (NIC/Passport) |
| `id_number` | `String?` | | ID Number |
| `id_doc_url` | `String?` | | Document upload URL |
| `id_verified` | `Boolean` | `@default(false)` | ID verification state |
| `verified_by` | `String?` | | Staff reference who verified ID |

---

### `Booking`
Reservations and stays tracking.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `booking_id` | `String` | `@id` | Primary Key |
| `guest_id` | `String` | | Guest reference |
| `room_id` | `String` | | Room reference |
| `check_in` | `DateTime` | | Scheduled check-in date |
| `check_out` | `DateTime` | | Scheduled check-out date |
| `status` | `BookingStatus`| `@default(Reserved)` | Reservation status |
| `created_at` | `DateTime` | `@default(now())` | Record creation timestamp |

---

### `Bill`
Consolidated folio bills for bookings.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `bill_id` | `String` | `@id` | Primary Key |
| `booking_id` | `String` | | Booking reference |
| `room_charges` | `Float` | `@default(0)` | Aggregated room rate sum |
| `food_charges` | `Float` | `@default(0)` | Order charges sum |
| `other_charges`| `Float` | `@default(0)` | Miscellaneous add-ons |
| `discount` | `Float` | `@default(0)` | Discount amount applied |
| `tax` | `Float` | `@default(0)` | Calculated tax rate amount |
| `total_amount` | `Float` | | Final total balance |
| `status` | `String` | `@default("open")` | Status ('open', 'finalized', 'paid') |

---

### `Payment`
Payment logs for guest bookings.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `payment_id` | `String` | `@id` | Primary Key |
| `booking_id` | `String` | | Booking reference |
| `amount` | `Float` | | Total paid amount |
| `method` | `PaymentMethod`| | Payment method chosen |
| `reference_no` | `String?` | | Transaction reference number |
| `status` | `PaymentStatus`| `@default(paid)` | Payment state |
| `refund_amount`| `Float` | `@default(0)` | Refunded portion if any |
| `refund_reason`| `String?` | | Reason for refund |
| `processed_by` | `String` | | Cashier Staff ID |

---

### `FoodOrder` & `OrderItem`
Restaurant and room service orders.

#### `FoodOrder`
| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `order_id` | `String` | `@id` | Primary Key |
| `booking_id` | `String` | | Booking reference |
| `total` | `Float` | | Order total |
| `status` | `FoodStatus`| `@default(placed)` | Kitchen status enum |

#### `OrderItem`
| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `order_item_id`| `String` | `@id` | Primary Key |
| `order_id` | `String` | | Order reference |
| `item_id` | `String` | | Menu Item reference |
| `quantity` | `Int` | | Quantity ordered |
| `price` | `Float` | | Unit price at time of order |

---

### `CleaningTask`
Housekeeping assignment logs.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `task_id` | `String` | `@id` | Primary Key |
| `room_id` | `String` | | Room reference |
| `assigned_to` | `String?` | | Cleaner Staff ID |
| `status` | `TaskStatus`| `@default(pending)` | Cleaning status |
| `priority` | `Int` | `@default(1)` | Priority level (higher is higher) |
| `notes` | `String?` | | Notes / special requests |

---

### `Notice` & `Notification`
Messaging & notice boards.

#### `Notice`
* Internal hotel notices posted by staff.
* Fields: `notice_id`, `title`, `body`, `created_by` (Staff ID), `created_at`.

#### `Notification`
* System notifications pushed to specific roles or individual staff members.
* Fields: `notif_id`, `recipient` (Staff ID, optional), `role_target` (Role, optional), `type`, `title`, `message`, `is_read`, `link`, `created_at`.

---

### `Inventory` & `Supplier`
Stock keeping and supply records.

#### `Inventory`
* Fields: `item_id`, `name`, `stock_qty`, `reorder_level`, `supplier_id`.

#### `Supplier`
* Fields: `supplier_id`, `name`, `contact`.

---

### `AuditLog`
Audit trails recording staff transactions.

| Field Name | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `log_id` | `String` | `@id` | Primary Key |
| `staff_id` | `String` | | Actor Staff ID |
| `action` | `String` | | Action performed (e.g. `UPDATE_GUEST`) |
| `target_type` | `String?` | | Table affected (e.g. `Guest`) |
| `target_id` | `String?` | | Record ID affected |
| `old_value` | `Json?` | | Old record state |
| `new_value` | `Json?` | | New record state |
| `ip_address` | `String?` | | Client IP address |
| `created_at` | `DateTime` | `@default(now())` | Event timestamp |
