# Grand Plaza Hotel Management System — Unified Entity Relationship Diagram

This document contains the **single, unified Entity Relationship (ER) Diagram** for the entire Grand Plaza Hotel Management System (HMS). It brings together every database entity, table, and schema file across all application modules into one comprehensive, interconnected model.

All entities, data types, primary keys, foreign keys, and cardinalities are strictly derived from the production schema (`prisma/schema.prisma`), database migrations (`supabase/migrations`), and backend service logic.

---

## Unified Master ER Diagram
![ER Diagram](./ER%20Diagram.drawio.svg)
```mermaid
erDiagram
    %% =========================================================================
    %% 1. RELATIONSHIPS & CARDINALITIES (ALL SUBSYSTEMS)
    %% =========================================================================

    %% Staff Identity & Operations
    Staff ||--o{ PasswordResetToken : "has"
    Staff ||--o{ Attendance : "logs"
    Staff ||--o{ Payment : "processes"
    Staff |o--o{ Guest : "verifies"
    Staff |o--o{ CleaningTask : "assigned_to"
    Staff ||--o{ RoomRate : "creates"
    Staff ||--o{ Notice : "publishes"
    Staff ||--o{ AuditLog : "triggers"
    Staff |o--o{ Notification : "receives"
    Staff ||--o{ StaffMessage : "sends"
    Staff |o--o{ StaffMessage : "receives"
    Staff |o--o{ ComplianceHold : "places"
    Staff |o--o{ ComplianceAccessAudit : "performs"

    %% Room Management
    Room ||--o{ Booking : "allocated_to"
    Room ||--o{ CleaningTask : "requires"

    %% Guest Reservations & Folios
    Guest ||--o{ Booking : "places"
    Booking ||--o{ Bill : "generates"
    Booking ||--o{ Payment : "settled_via"
    Booking ||--o{ FoodOrder : "orders"

    %% Kitchen Orders, Menu Catalog & Inventory Supply Chain (M:N via MenuItemIngredient)
    FoodOrder ||--|{ OrderItem : "contains"
    MenuItem ||--o{ OrderItem : "ordered_in"
    MenuItem ||--o{ MenuItemIngredient : "requires"
    Inventory ||--o{ MenuItemIngredient : "ingredient_for"
    Supplier ||--o{ Inventory : "supplies"

    %% Regulatory Compliance & Legal Holds (M:N via ComplianceHoldLog)
    ComplianceLog ||--o{ ComplianceHoldLog : "held_by"
    ComplianceHold ||--o{ ComplianceHoldLog : "applies_to"

    %% =========================================================================
    %% 2. COMPLETE ENTITY DEFINITIONS & ATTRIBUTES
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

## Entity & Cardinality Summary Table

The table below summarizes all 25 database entities represented in the single diagram above, detailing their primary keys, foreign key targets, cardinalities, and cascade behaviors:

| Entity / Table | Source Model | Primary Key | Foreign Keys (Parent Entity) | Cardinality | Cascade Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Staff`** | `Staff` | `staff_id` | *None* (Root Entity) | 1 to Many across operations | Root Actor |
| **`PasswordResetToken`** | `PasswordResetToken` | `token_id` | `staff_id` $\rightarrow$ `Staff` | `Staff ||--o{ PasswordResetToken` (1:N) | `CASCADE` |
| **`Attendance`** | `Attendance` | `att_id` | `staff_id` $\rightarrow$ `Staff` | `Staff ||--o{ Attendance` (1:N) | `CASCADE` |
| **`Room`** | `Room` | `room_id` | *None* (Inventory Entity) | 1 to Many bookings & tasks | `RESTRICT` |
| **`RoomRate`** | `RoomRate` | `rate_id` | `created_by` $\rightarrow$ `Staff` | `Staff ||--o{ RoomRate` (1:N) | `RESTRICT` |
| **`Guest`** | `Guest` | `guest_id` | `verified_by` $\rightarrow$ `Staff` (Optional) | `Staff \|o--o{ Guest` (0..1:N) | `SET NULL` |
| **`Booking`** | `Booking` | `booking_id` | `guest_id` $\rightarrow$ `Guest`, `room_id` $\rightarrow$ `Room` | `Guest \|\|--o{ Booking`, `Room \|\|--o{ Booking` | `RESTRICT` |
| **`Bill`** | `Bill` | `bill_id` | `booking_id` $\rightarrow$ `Booking` | `Booking ||--o{ Bill` (1:N) | `CASCADE` |
| **`Payment`** | `Payment` | `payment_id` | `booking_id` $\rightarrow$ `Booking`, `processed_by` $\rightarrow$ `Staff` | `Booking \|\|--o{ Payment`, `Staff \|\|--o{ Payment` | `CASCADE` on Booking |
| **`FoodOrder`** | `FoodOrder` | `order_id` | `booking_id` $\rightarrow$ `Booking` | `Booking ||--o{ FoodOrder` (1:N) | `CASCADE` |
| **`MenuItem`** | `MenuItem` | `item_id` | *None* (Menu Catalog) | 1 to Many order items & recipes | `RESTRICT` |
| **`OrderItem`** | `OrderItem` | `order_item_id` | `order_id` $\rightarrow$ `FoodOrder`, `item_id` $\rightarrow$ `MenuItem` | `FoodOrder \|\|--\|{ OrderItem` (1:1..N) | `CASCADE` on Order |
| **`MenuItemIngredient`** | `MenuItemIngredient` | `id` | `item_id` $\rightarrow$ `MenuItem`, `inventory_id` $\rightarrow$ `Inventory` | **M:N Junction** (`MenuItem` $\leftrightarrow$ `Inventory`) | `CASCADE` on both |
| **`Inventory`** | `Inventory` | `item_id` | `supplier_id` $\rightarrow$ `Supplier` | `Supplier ||--o{ Inventory` (1:N) | `RESTRICT` |
| **`Supplier`** | `Supplier` | `supplier_id` | *None* (Vendor Master) | 1 to Many inventory items | `RESTRICT` |
| **`CleaningTask`** | `CleaningTask` | `task_id` | `room_id` $\rightarrow$ `Room`, `assigned_to` $\rightarrow$ `Staff` (Optional) | `Room \|\|--o{ CleaningTask`, `Staff \|o--o{ CleaningTask` | `SET NULL` on Cleaner |
| **`Notice`** | `Notice` | `notice_id` | `created_by` $\rightarrow$ `Staff` | `Staff ||--o{ Notice` (1:N) | `RESTRICT` |
| **`StaffMessage`** | `StaffMessage` | `message_id` | `sender_id` $\rightarrow$ `Staff`, `recipient_id` $\rightarrow$ `Staff` (Optional) | `Staff \|\|--o{ StaffMessage`, `Staff \|o--o{ StaffMessage` | `CASCADE` on Staff |
| **`Notification`** | `Notification` | `notif_id` | `recipient` $\rightarrow$ `Staff` (Optional for broadcast) | `Staff \|o--o{ Notification` (0..1:N) | `SET NULL` on Staff |
| **`AuditLog`** | `AuditLog` | `log_id` | `staff_id` $\rightarrow$ `Staff` | `Staff ||--o{ AuditLog` (1:N) | `RESTRICT` |
| **`ComplianceLog`** | `ComplianceLog` | `id` | `actor_user_id` $\rightarrow$ `Staff` (Logical) | 1 to Many hold associations | `RESTRICT` |
| **`ComplianceHold`** | `ComplianceHold` | `hold_id` | `created_by` $\rightarrow$ `Staff` (Owner) | `Staff |o--o{ ComplianceHold` (0..1:N) | `RESTRICT` |
| **`ComplianceHoldLog`** | `ComplianceHoldLog` | `id` | `log_id` $\rightarrow$ `ComplianceLog`, `hold_id` $\rightarrow$ `ComplianceHold` | **M:N Junction** (`ComplianceLog` $\leftrightarrow$ `ComplianceHold`) | `CASCADE` on both |
| **`ComplianceDailyArchive`**| `ComplianceDailyArchive`| `archive_id` | *None* (`partition_date` is Unique Date) | Cryptographic SHA-256 partition ledger | Standalone Ledger |
| **`ComplianceAccessAudit`**| `ComplianceAccessAudit`| `id` | `actor_user_id` $\rightarrow$ `Staff` (Owner) | `Staff |o--o{ ComplianceAccessAudit` (0..1:N) | Standalone Audit |

---

## Database Enumerations Reference

| Enum Name | Defined Values | Usage Domain |
| :--- | :--- | :--- |
| **`Role`** | `SystemAdmin`, `Owner`, `Manager`, `Receptionist`, `Cooker`, `Cleaner` | System authorization and access boundaries |
| **`RoomStatus`** | `Available`, `Occupied`, `Dirty`, `Cleaning_In_Progress`, `Cleaned` | Real-time housekeeping & reservation lifecycle |
| **`BookingStatus`** | `Reserved`, `Checked_In`, `Checked_Out`, `Cancelled` | Guest stay reservation states |
| **`PaymentMethod`** | `cash`, `card`, `qr`, `transfer` | Supported payment settlement channels |
| **`PaymentStatus`** | `paid`, `partial`, `refunded`, `pending` | Folio billing ledger states |
| **`TaskStatus`** | `pending`, `assigned`, `in_progress`, `done` | Housekeeping queue progression |
| **`FoodStatus`** | `placed`, `preparing`, `served`, `cancelled` | Kitchen Display System (KDS) order states |
| **`ComplianceSeverity`**| `INFO`, `WARN`, `ERROR`, `CRITICAL` | Regulatory security severity levels |
| **`ComplianceHoldStatus`**| `ACTIVE`, `RELEASED` | Legal preservation hold states |
| **`ArchiveStatus`** | `SEALED`, `VERIFIED`, `TAMPERED` | Cryptographic SHA-256 integrity verification states |
