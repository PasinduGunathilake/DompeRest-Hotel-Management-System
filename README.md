# Grand Hotel Management System

A hotel management application with separate System Administrator, Owner,
Manager, Receptionist, Cooker, and Cleaner roles. It supports staff and account
management, rooms, reservations, billing, kitchen orders, housekeeping, inventory,
reports, and compliance logs.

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
DIRECT_URL="postgresql://postgres:<your_password>@localhost:5432/<your_db_name>?schema=public"

# NextAuth configuration
NEXTAUTH_SECRET="your_nextauth_secret_key"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Setup Database Schema
Sync your database with the Prisma schema layout:
```bash
npx prisma db push
```

### 4. Seed a Fresh Development Database (Optional)

The seed deletes existing hotel records and staff accounts before adding sample
data. Use it only for a fresh or disposable development database. Skip this step
when updating an existing installation.

Populate sample rooms, staff accounts, kitchen menus, and stock levels:
```bash
npx prisma db seed
```

### 5. Create the System Administrator

After schema setup and any sample seeding, create the separate administrator account:

```bash
npx prisma generate
npm run admin:create
```

The default username is `sysadmin`. The command prints a generated password when
it creates the account. Save that password for sign-in. For an existing database
that does not yet have the new role, follow the upgrade instructions below.

### 6. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to access the portal.

## Separate System Administrator Access

`SystemAdmin` is a separate role from `Owner`, with full access to staff, hotel
operations, reports, and compliance logs. Sign in through `/login`; this role
opens the protected `/system-admin` dashboard. Only System Administrators can
create or modify other System Administrator accounts. Owners keep their existing
hotel permissions. Both administrative roles are exempt from attendance.

### Sign In

1. Open [http://localhost:3000/login](http://localhost:3000/login), or `/login` on your deployed site.
2. Enter username `sysadmin` and password `sisadminpassword` for the configured System Administrator account.
3. After sign-in, the application opens `/system-admin` automatically.

These are the credentials configured for this installation. Accounts provisioned
elsewhere use the password supplied or generated during their own setup.

The administration dashboard links to account management, hotel operations,
reports, and audit logs. The sidebar provides access to the remaining hotel
sections. If already signed in as Owner or another staff member, sign out first.

| Role | Default dashboard | Account-management permissions |
|---|---|---|
| **System Administrator** (`SystemAdmin`) | `/system-admin` | Create and manage accounts of every role, including other System Administrators. |
| **Owner** | `/dashboard` | Create and manage hotel staff accounts; cannot create or modify System Administrators or enter `/system-admin`. |
| **Manager** | `/dashboard` | Create and manage Receptionist, Cooker, and Cleaner accounts. |

Users cannot deactivate their own accounts. System Administrators and Owners
can both access compliance logs; other roles cannot.

### Upgrade an Existing Installation

To add the first System Administrator to an existing database without reseeding:

```bash
npx prisma generate
npm run admin:create -- --apply-schema
```

This applies only the additive enum change in
`prisma/changes/add-system-admin.sql` and creates `sysadmin` with a random password
printed once in the terminal. Save that password. Repeating the command preserves
existing accounts and passwords. Optional environment variables are
`SYSTEM_ADMIN_USERNAME`, `SYSTEM_ADMIN_EMAIL`, and `SYSTEM_ADMIN_PASSWORD`
(at least 12 characters). The default account email is `sysadmin@hotel.local`;
set `SYSTEM_ADMIN_EMAIL` to your real address when provisioning if needed.

For a fresh database already synced with `prisma db push`, run `npm run admin:create`
after any sample seeding. The sample seed resets hotel data; do not run it to add
administrator access to an existing system. Deploy/restart the updated application
after setup so its authentication and permissions recognize the new role.

For a local production server, rebuild and start the application:

```bash
npm run build
npm start
```

### Customize the Administrator Account

Set these optional variables in `.env` before running `npm run admin:create`:

| Variable | Default / behavior |
|---|---|
| `SYSTEM_ADMIN_USERNAME` | `sysadmin` |
| `SYSTEM_ADMIN_EMAIL` | `sysadmin@hotel.local`; use your real address if needed. |
| `SYSTEM_ADMIN_PASSWORD` | Generated randomly when omitted; a supplied password must contain at least 12 characters. |

To use the documented password when creating a new administrator account, set:

```env
SYSTEM_ADMIN_PASSWORD="sisadminpassword"
```

Provisioning preserves an existing active System Administrator with the same
username. It does not reset that account's password, change another account's
role, or reactivate a suspended account. Additional System Administrator accounts
can also be created from the Staff Directory while signed in as a System Administrator.

## Login Details

The `sysadmin` credentials below are configured for this installation. The other
hotel staff accounts are created by the optional sample seed. The administrator
account is provisioned separately using `npm run admin:create`.

| Role | Username | Password | Access / Portal Features |
|---|---|---|---|
| **System Administrator** | `sysadmin` | `sisadminpassword` | Separate `/system-admin` dashboard; full access to accounts, hotel operations, reports, and audit logs. |
| **Owner** | `admin` | `adminpassword` | Hotel management dashboard, staff management, financial reports, analytics, and compliance logs. |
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
