# Grand Plaza Hotel Management System (HMS) — User Documentation

**Document Version:** 1.0.0  
**Date:** 2026.11.20  
**Application:** Grand Plaza Hotel Management System (HMS)  
**Team:** HMS Development Team  

---

## Index

1. Copyright & Licensing — Page 2
2. Introduction — Page 3
3. Installation Guide — Page 4
4. Getting Started with the Interface (Main Features) — Page 7
5. Navigating the Interface (Step-by-Step Instructions) — Page 14
6. Troubleshooting and FAQs — Page 24
7. Support Information — Page 27

---

## 1. Copyright & Licensing

**© 2026 Grand Plaza HMS Project Team. All rights reserved.**

This document and the Grand Plaza Hotel Management System software are protected by copyright law. You may not copy, share, change, or distribute this software without written permission from the project team.

---

## 2. Introduction

The **Grand Plaza Hotel Management System (HMS)** is an easy-to-use web application designed to manage everyday operations in a hotel. It connects the front desk, kitchen, housekeeping, and management into one simple system.

The system helps hotel staff to:
* View room status in real-time (Available, Occupied, Dirty, Cleaning, Cleaned).
* Check in guests and upload their identity cards or passports safely.
* Take room-service food orders and send them directly to the kitchen screen.
* Automatically assign dirty rooms to cleaners when guests check out.
* Automatically deduct food ingredients from inventory when meals are prepared.
* Combine room charges, food bills, and advance payments into one printable PDF invoice.
* Automatically record staff clock-in times when they log in each day.

The software supports **5 staff roles**:
1. **Owner:** Full access to hotel earnings, staff salaries, system settings, and compliance audit logs.
2. **Manager:** Manages staff, room rates, food inventory, notices, and attendance.
3. **Receptionist:** Manages front desk room bookings, guest check-ins, food orders, and checkout bills.
4. **Cooker (Chef):** Views incoming food orders on a kitchen screen, tracks preparation, and updates menu availability.
5. **Cleaner (Housekeeper):** Uses a mobile-friendly screen to view assigned dirty rooms and mark them cleaned.

---

## 3. Installation Guide

### Prerequisites
To use the Grand Plaza Hotel Management System, you need:
1. A computer, laptop, tablet, or mobile phone with an internet or local network connection.
2. Any modern web browser:
   * Google Chrome *(Recommended)*
   * Mozilla Firefox
   * Microsoft Edge
   * Apple Safari
3. A valid username and password provided by the hotel manager.

---

### Accessing the System
Open your web browser and enter the system web address (for example: `http://localhost:3000` or the link given by your administrator).

---

### Installing the Software on a Local Computer (For Admins & Developers)

#### 1. Installing Node.js
1. Go to the official Node.js website: [https://nodejs.org](https://nodejs.org)
2. Download the **LTS (Long Term Support)** version.
3. Open the installer and follow the setup instructions with default settings.
4. Verify your installation by opening Command Prompt and typing:
   ```bash
   node -v
   npm -v
   ```
   You will see the installed version numbers.

```
[ Insert Screenshot: Terminal window showing node -v and npm -v ]
```

#### 2. Installing Microsoft Visual Studio Code
1. Download VS Code from: [https://code.visualstudio.com](https://code.visualstudio.com)
2. Install the program using default settings.

#### 3. Installing Project Dependencies
1. Open the project folder in VS Code or Terminal.
2. Run the following command to install required packages:
   ```bash
   npm install
   ```

```
[ Insert Screenshot: Terminal output running 'npm install' ]
```

#### 4. Setting Up the Database
The system uses PostgreSQL and Prisma.
1. Make sure your PostgreSQL database is running.
2. Open the `.env` file in the project root folder and check the database connection:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5433/hotel_management?schema=public"
   DIRECT_URL="postgresql://postgres:password@localhost:5433/hotel_management?schema=public"
   NEXTAUTH_SECRET="your_secret_key"
   NEXTAUTH_URL="http://localhost:3000"
   ```
3. Push the database structure and generate the Prisma client:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
4. Load sample rooms, test users, and menu items by seeding the database:
   ```bash
   npx prisma db seed
   ```

```
[ Insert Screenshot: Terminal output running 'npx prisma db seed' ]
```

#### 5. Running the Application
Start the development server with:
```bash
npm run dev
```

```
[ Insert Screenshot: Terminal showing 'Ready on http://localhost:3000' ]
```

Open your browser and visit: **`http://localhost:3000`**

---

### Default Test Login Accounts

| Role | Username | Password | Default Screen |
| :--- | :--- | :--- | :--- |
| **Owner** | `admin` | `adminpassword` | Dashboard & Compliance |
| **Manager** | `manager1` | `managerpassword` | Dashboard, Staff & Inventory |
| **Receptionist** | `reception1` | `receptionpassword` | Receptionist Room Grid |
| **Cooker** | `cook1` | `cookpassword` | Kitchen Kanban Orders |
| **Cleaner** | `cleaner1` | `cleanerpassword` | Mobile Housekeeping Board |

```
[ Insert Screenshot: Login page with Username and Password fields ]
```

---

## 4. Getting Started with the Interface (Main Features)

### 1. Dashboard
The Dashboard gives hotel owners and managers a live summary of hotel activity, including:
* Number of available, occupied, dirty, and cleaned rooms.
* Food items that are running low in stock.
* Count of active kitchen orders (new, preparing, served).
* Number of staff members on duty today.
* Recent system updates and staff notifications.

```
[ Insert Screenshot: Executive Dashboard showing room counters and status cards ]
```

---

### 2. Receptionist Room Matrix
The Room Matrix is an interactive, color-coded floor grid that shows all hotel rooms:
* 🟢 **Available (Green):** Ready for new guests to check in.
* 🔵 **Occupied (Blue):** Guest is currently staying (allows food ordering, room transfer, and checkout).
* 🔴 **Dirty (Red):** Guest has checked out; room needs cleaning.
* 🟡 **Cleaning in Progress (Yellow):** A housekeeper is currently cleaning this room.
* 🔷 **Cleaned (Cyan):** Room is clean and ready for front-desk inspection or immediate check-in.

Staff can also filter rooms by floor level or room type (Standard, Deluxe, Suite).

```
[ Insert Screenshot: Front Desk Room Matrix with color-coded room cards ]
```

---

### 3. Guest Management
The Guests module allows front-desk staff to:
* Search guests by name, phone number, email, or ID number.
* Register new guests with their personal contact details.
* Upload photos or PDF scans of National Identity Cards (NIC) or Passports.
* View previous booking history and payment records for each guest.

```
[ Insert Screenshot: Guests page showing guest directory and add guest form ]
```

---

### 4. Bookings & Reservations
This module manages guest room reservations:
* Checks room availability automatically so rooms cannot be double-booked for the same dates.
* Calculates stay charges based on night-by-night dynamic rates (standard vs. holiday rates).
* Records advance deposits paid by cash, card, QR code, or bank transfer.
* Marks the room as Occupied automatically when a guest checks in today.

```
[ Insert Screenshot: New Booking screen with date picker and room selection ]
```

---

### 5. Invoices & Checkout Billing
The Billing module handles guest checkouts:
* Calculates total room stay charges automatically.
* Adds up all restaurant and room-service food orders for that room.
* Deducts any advance deposits already paid by the guest.
* Allows adding discounts or extra charges (laundry, damage fees).
* Generates an official, itemized PDF receipt with one click.
* Marks the room as **Dirty** and automatically assigns it to a cleaner.

```
[ Insert Screenshot: Checkout Billing summary with charges and download invoice button ]
```

---

### 6. Kitchen Orders (Kanban Board)
The Kitchen module helps chefs manage food orders:
* Shows incoming room-service orders in three easy columns:
  1. **New Orders:** Newly placed orders with room number, items, and special notes.
  2. **Preparing:** Food currently being cooked on the stove.
  3. **Served Today:** Orders that have been delivered to guest rooms.
* Checks raw food inventory automatically: if an ingredient is missing, the system warns the chef.
* Deducts ingredients (bread, eggs, meat) from stock as soon as cooking starts.
* Includes a **Menu Availability** page to switch dishes between "Available" and "Sold Out".

```
[ Insert Screenshot: Kitchen Kanban Board showing New Orders, Preparing, and Served ]
```

---

### 7. Housekeeping (Cleaners' Screen)
Optimized for mobile phones so cleaners can use it while working on hotel floors:
* Shows dirty rooms assigned to the cleaner, ordered by priority (VIP/urgent rooms first).
* Allows claiming unassigned dirty rooms with one click.
* **"Start Cleaning" button:** Changes room status to yellow (Cleaning in Progress).
* **"Finish Cleaning" button:** Marks the room as Cleaned and automatically notifies the front desk.

```
[ Insert Screenshot: Mobile cleaner view showing task cards with Start/Finish buttons ]
```

---

### 8. Inventory & Supplies
Helps managers track food ingredients and hotel supplies:
* Displays current stock quantities for all items.
* Shows warning badges when stock falls below reorder levels.
* Lets managers add newly received stock (Restock) or record used stock.
* Stores contact information for suppliers and vendors.

```
[ Insert Screenshot: Inventory page with stock levels and restock button ]
```

---

### 9. Staff & Shift Attendance
Manages hotel employee profiles and shift records:
* View, add, edit, or deactivate staff accounts.
* Sets employee roles, departments, contact details, and monthly salaries.
* Records staff clock-in times automatically when they log in each morning.
* Allows managers to export monthly attendance records to an **Excel file (.xlsx)** for payroll.

```
[ Insert Screenshot: Staff attendance table with 'Export to Excel' button ]
```

---

### 10. Staff Messages & Notice Board
Provides internal communication across hotel departments:
* **Direct Messages:** Send private chat messages to any staff member.
* **Department Channels:** Send messages to specific groups (`FRONT_DESK`, `KITCHEN`, `HOUSEKEEPING`, `MANAGEMENT`, or `ALL`).
* **Urgent Flag:** Highlights urgent messages in bright red.
* **Auto-Cleanup (24 Hours):** Chat messages are automatically deleted after 24 hours to keep the database fast and clean.
* **Notice Board:** Post company announcements that stay pinned on all staff dashboards.

```
[ Insert Screenshot: Internal messaging screen with department channels and chat box ]
```

---

### 11. Compliance & Security Logs (Owner Only)
A private security area accessible only to the hotel Owner:
* Tracks all important system actions (logins, price changes, room transfers, checkouts).
* Stores records safely for a minimum of 90 days.
* Allows the Owner to place **Legal Holds** on important records so they are never deleted.
* Creates daily sealed backup files with security hashes (SHA-256).

```
[ Insert Screenshot: Compliance logs page with search filters and hold management ]
```

---

## 5. Navigating the Interface (Step-by-Step Instructions)

### 1. How to Log In & Clock In for Your Shift

```
[ Insert Screenshot: Login page with username, password, and sign in button ]
```

1. Open your browser and go to `http://localhost:3000/login`.
2. Type your **Username** and **Password**.
3. (Optional) Check **Remember Me** to stay logged in.
4. Click **Sign In**.
5. **What happens next:**
   * If you are not the Owner, the system automatically marks you as **Present** with today's clock-in time and notifies your manager.
   * You are taken directly to your role's home page:
     * Owner & Manager $\rightarrow$ Dashboard
     * Receptionist $\rightarrow$ Room Matrix
     * Cooker $\rightarrow$ Kitchen Orders
     * Cleaner $\rightarrow$ Housekeeping Tasks

---

### 2. How to Check In a Walk-In Guest

```
[ Insert Screenshot: Room Matrix with an Available green room card selected ]
```

1. Go to the **Receptionist** page (`/receptionist`).
2. Find any green room card marked **Available** (or blue marked **Cleaned**).
3. Click the **Check In** button on that room card.
4. In the check-in window:
   * **For an existing guest:** Type their phone number or name in the search box to load their details.
   * **For a new guest:** Enter their Name, Phone, Email, Address, and ID Type (NIC or Passport).
   * **Upload ID:** Click **Upload Document**, choose the photo or scan of their ID/Passport, and upload it.

```
[ Insert Screenshot: Check-in modal showing guest fields and upload document button ]
```

5. Pick the **Check-Out Date** (the system shows the total price based on the number of nights).
6. If the guest pays an advance deposit, type the amount and choose the payment method (Cash, Card, QR, or Transfer).
7. Click **Confirm Check-In**.
8. **Result:** The room turns blue (**Occupied**), and the guest is officially checked in.

---

### 3. How to Transfer a Guest to Another Room Mid-Stay

```
[ Insert Screenshot: Room Transfer modal with target room dropdown and reason field ]
```

1. On the `/receptionist` page, locate the guest's current room card (marked **Occupied**).
2. Click the options menu on the card and choose **Transfer Room**.
3. Select an available new room from the **Target Room** dropdown.
4. Type the reason for the transfer (e.g., *"AC repair needed"* or *"Guest requested higher floor"*).
5. Click **Confirm Transfer**.
6. **Result:**
   * The new room becomes **Occupied** and takes over all existing guest bills.
   * The old room automatically turns red (**Dirty**).
   * An urgent cleaning task is automatically sent to housekeeping to clean the vacated room.

---

### 4. How to Place a Room-Service Food Order

```
[ Insert Screenshot: Food Order screen with menu items, quantities, and dietary notes ]
```

1. On the `/receptionist` page, click **Food Order** on any **Occupied** room card.
2. Select the items the guest wants to order and enter the quantities.
3. (Optional) Enter any **Dietary Notes** (for example: *"No salt"* or *"Extra spicy"*).
4. Click **Submit Food Order**.
5. **Result:** The kitchen screen sounds an alert chime, the order appears on the kitchen Kanban board, and the cost is added to the guest's room tab.

---

### 5. How Kitchen Staff Cook and Complete Orders

```
[ Insert Screenshot: Kitchen Kanban order card with 'Start Cooking' button ]
```

1. Open the `/kitchen` page on the kitchen screen.
2. New orders appear in the **New Orders** column with an elapsed timer.
3. When you begin cooking, click **Start Cooking** (the order moves to **Preparing**).
   * *Note: If any ingredient is out of stock in the inventory, the system will show an error and prevent cooking until restocked.*
4. When the food is ready and sent to the room, click **Mark as Served**.
5. **Result:** The order moves to **Served Today**, and a notification is sent to the receptionist confirming delivery.

---

### 6. How to Turn Menu Items On or Off (Kitchen)

```
[ Insert Screenshot: Menu Items list with Available/Sold Out toggle switches ]
```

1. In the kitchen screen sidebar, click **Menu Items** (`/kitchen/menu`).
2. Find the dish you want to change.
3. Click the toggle switch next to it to change between **Available** and **Sold Out**.
4. **Result:** Items marked "Sold Out" cannot be selected by the receptionist when ordering food.

---

### 7. How Housekeepers Clean Rooms and Mark Them Ready

```
[ Insert Screenshot: Cleaner screen showing assigned tasks with Start and Finish buttons ]
```

1. Cleaners open `/cleaner` on their mobile phone or tablet.
2. View your **Assigned Tasks** list (urgent rooms are at the top).
   * If there are unassigned rooms, you can tap **Claim Task** to take one.
3. When you enter the room, tap **Start Cleaning** (the room card turns yellow: *Cleaning in Progress*).
4. When the room is clean, beds are made, and towels are replaced, tap **Finish Cleaning**.
5. **Result:** The room turns cyan (**Cleaned**), and an alert appears on the front-desk screen telling reception the room is ready.

---

### 8. How to Check Out a Guest and Print a Bill

```
[ Insert Screenshot: Checkout folio screen with room charges, food charges, and Settle button ]
```

1. On the `/receptionist` page, click **Checkout** on the guest's room card.
2. The system automatically displays:
   * **Room Stay Charges:** Calculated for all nights stayed.
   * **Food Orders:** An itemized list of all room-service orders.
   * **Advance Deductions:** Any deposit paid earlier is automatically subtracted.
   * **Discounts or Extra Fees:** Add laundry fees or discounts if applicable.
3. Choose the settlement **Payment Method** (Cash, Card, QR, or Bank Transfer).
4. Click **Settle Bill & Finalize Checkout**.

```
[ Insert Screenshot: Generated PDF invoice displayed in preview window ]
```

5. **Result:**
   * A clean, formatted PDF invoice is generated immediately. Click **Download Invoice** to print or save it.
   * The room turns red (**Dirty**).
   * The system automatically finds the cleaner with the lightest workload and assigns them to clean the room.

---

### 9. How to Manage Staff and Export Attendance to Excel

```
[ Insert Screenshot: Staff directory with Add Staff button and salary fields ]
```

1. Log in as an Owner or Manager and go to `/staff`.
2. **To add a new employee:**
   * Click **+ Add Staff Member**.
   * Fill in their Name, Username, Role, Department, Phone, Email, and Salary.
   * Click **Save Staff Member**.
3. **To export attendance records for monthly salary:**
   * Click **Attendance** (`/staff/attendance`).
   * Choose the date range.
   * Click **Export to Excel**.
   * An `.xlsx` spreadsheet file will download with all clock-in times and working hours.

---

### 10. How to Send Staff Messages and Post Notices

```
[ Insert Screenshot: Staff messaging screen with channel dropdown and message box ]
```

1. Click **Notices** in the navigation menu (`/notices`).
2. **To send a quick staff message:**
   * Pick a department channel (e.g., `FRONT_DESK`, `KITCHEN`, `HOUSEKEEPING`) or pick a specific person.
   * Type your message.
   * Check **Urgent** if it needs immediate attention.
   * Click **Send**. *(Messages delete automatically after 24 hours).*
3. **To post a permanent company notice (Managers/Owners):**
   * Click **+ New Notice Bulletin**.
   * Type the Title and Message.
   * Click **Publish Notice**.

---

## 6. Troubleshooting and FAQs

### Common Problems and Solutions

* **Problem: I cannot log in / "Invalid username or password".**
  * *Solution 1:* Check that your username and password are typed correctly (passwords are case-sensitive).
  * *Solution 2:* Make sure Caps Lock is turned off.
  * *Solution 3:* Ask your hotel manager if your account is active. Inactive accounts cannot log in.
  * *Solution 4:* If you forgot your password, an administrator can reset it in the Staff directory.

* **Problem: My screen says "Unassigned / Awaiting Activation".**
  * *Reason:* Your account was created, but a manager has not yet assigned you a role (Receptionist, Cooker, Cleaner, etc.).
  * *Solution:* Ask your hotel manager to assign your role in the Staff page.

* **Problem: Kitchen order cannot be cooked / "Insufficient Stock" error.**
  * *Reason:* The dish needs ingredients that have run out in the inventory.
  * *Solution:* Go to `/inventory`, find the ingredient, and record a **Restock** with newly arrived stock. Once stock is available, the chef can start cooking.

* **Problem: Room booking fails / "Room already reserved for selected dates".**
  * *Reason:* Another guest has already booked this room for overlapping dates.
  * *Solution:* Choose different dates or pick another available room of the same type.

* **Problem: A cleaner cannot see their assigned room.**
  * *Solution 1:* Make sure the cleaner has logged in today so the system knows they are on shift.
  * *Solution 2:* Refresh the `/cleaner` page to pull newly assigned rooms.
  * *Solution 3:* Check the "Pending Tasks" list; if the room was not auto-assigned, tap **Claim Task** to take it.

* **Problem: PDF invoice does not download or pop up.**
  * *Solution 1:* Check your browser's address bar to make sure pop-up windows are allowed for this site.
  * *Solution 2:* Click the **Download Invoice** button again on the checkout screen.

* **Problem: Pages load slowly or freeze.**
  * *Solution 1:* Check your internet or Wi-Fi connection.
  * *Solution 2:* Clear your browser cache (`Ctrl + Shift + Delete`) and refresh the page (`Ctrl + F5`).

---

### Frequently Asked Questions (FAQ)

**Q: Can I use this system on mobile phones and tablets?**  
**A:** Yes. The Housekeeping portal (`/cleaner`) and Kitchen screen (`/kitchen`) are fully responsive and work smoothly on smartphones and tablets.

**Q: What happens if no cleaners are clocked in when a guest checks out?**  
**A:** The room is safely marked as **Dirty** and placed in the "Pending Tasks" list. As soon as a cleaner clocks in, they can claim the room or a manager can assign it.

**Q: Can a guest change rooms during their stay?**  
**A:** Yes. Front desk staff can use the **Transfer Room** button. All bills and food tabs transfer to the new room automatically, and the old room is scheduled for cleaning.

**Q: How does dynamic seasonal pricing work?**  
**A:** Managers can enter custom holiday or seasonal prices in `/rooms/rates`. When booking a stay, the system automatically applies the seasonal price for those specific dates.

**Q: How long are chat messages saved?**  
**A:** Staff chat messages are temporary and delete automatically after **24 hours**. Permanent announcements should be posted on the **Company Notice Board**.

**Q: Who can view the Compliance Audit logs?**  
**A:** Only users with the **Owner** role can view compliance audit logs and legal holds (`/compliance`).

---

## 7. Support Information

For technical help, bug reports, or account resets, please contact the development team:

| Name | Student Registration No. | Email Address | Project Role |
| :--- | :--- | :--- | :--- |
| **Pasindu Gunathilake** | `2021/CSC/028` | `2021csc028@univ.jfn.ac.lk` | Project Lead & Full-Stack Developer |
| **Dinusha Kasun Heenatiyangala** | `2021/CSC/035` | `2021csc035@univ.jfn.ac.lk` | Backend & Database Engineer |
| **Daniru Jayangana** | `2021/CSC/042` | `2021csc042@univ.jfn.ac.lk` | Frontend & UI/UX Developer |
| **Umal Dissanayaka** | `2021/CSC/056` | `2021csc056@univ.jfn.ac.lk` | QA & Systems Analyst |

**Department:** Department of Computer Science, Faculty of Science, University of Jaffna  
**GitHub Repository:** [https://github.com/PasinduGunathilake/hotel-management-system](https://github.com/PasinduGunathilake/hotel-management-system)
