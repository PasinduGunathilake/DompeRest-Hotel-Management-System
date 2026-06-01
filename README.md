This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Getting Started

To run the Grand Hotel Management System locally, follow these steps:

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory and add the following keys:
```env
# Database connection URL for local PostgreSQL
DATABASE_URL="postgresql://postgres:<your_password>@localhost:5432/<your_db_name>?schema=public"

# NextAuth configuration
NEXTAUTH_SECRET="your_nextauth_secret_key"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Setup Database Schema
Sync your database with the Prisma schema layout:
```bash
npx prisma db push
```

### 4. Seed the Database
Populate your database with the sample rooms, staff accounts, kitchen menus, and stock levels:
```bash
npx prisma db seed
```

### 5. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to access the portal.

## Sample Login Details

You can use the following default credentials seeded in the database to test the various role-based portals:

| Role | Username | Password | Access / Portal Features |
|---|---|---|---|
| **Owner (Admin)** | `admin` | `adminpassword` | Owner Admin Dashboard, creating Managers, full financial reports & analytics, system configurations. |
| **Manager** | `manager1` | `managerpassword` | Manager Dashboard, creating Receptionists/Cleaners/Cookers, notices bulletin management, reports & analytics. |
| **Receptionist** | `reception1` | `receptionpassword` | Front Desk, bookings management, guest profiles, food order placement, billing checkouts, attendance desk logging. |
| **Cooker** | `cook1` | `cookpassword` | Kitchen panel, view active room service food orders, mark orders preparation status. |
| **Cleaner** | `cleaner1` | `cleanerpassword` | Cleaner dashboard, pick up pending cleaning tasks, update room cleaning status. |

## Seeded Database Context

Here is the context of other entities seeded in the database:

### Rooms Registry
- **Standard Rooms** (`$100.00`/night): `101`, `102`, `103` (Floor 1), `201` (Floor 2)
- **Deluxe Rooms** (`$180.00`/night): `104`, `105` (Floor 1), `202`, `203` (Floor 2)
- **Suite Rooms** (`$350.00`/night): `204`, `205` (Floor 2)

### Kitchen Menu Items
- **Beverages**: House Blend Coffee (`$4.50`), Fresh Orange Juice (`$5.00`)
- **Main Course**: Club Sandwich with Fries (`$14.00`), Penne Arrabbiata Pasta (`$16.50`)
- **Salads/Starters**: Classic Caesar Salad (`$12.00`)
- **Desserts**: Chocolate Fudge Cake (`$8.50`)

### Suppliers & Inventory Stock
- **Supplier 1**: *Fresh Food Distributors* (Contact: `+1 234 567 8901`)
  - Inventory: Coffee Beans (kg) [Stock: 50, Reorder level: 10]
  - Inventory: Flour (kg) [Stock: 100, Reorder level: 20]
- **Supplier 2**: *Linen & Cleaning Supplies Ltd* (Contact: `+1 987 654 3210`)
  - Inventory: Bed Sheets (King) [Stock: 30, Reorder level: 5]
  - Inventory: All-purpose Cleaner (L) [Stock: 15, Reorder level: 5]


## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
