// @ts-ignore
import { PrismaClient, Role, RoomStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seeding database...');

  // 1. Clean existing records (optional but useful for fresh seed)
  // Delete in reverse order of relationships to prevent foreign key errors
  await prisma.session.deleteMany({});
  await prisma.account.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.notice.deleteMany({});
  await prisma.cleaningTask.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.menuItem.deleteMany({});
  await prisma.foodOrder.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.bill.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.guest.deleteMany({});
  await prisma.roomRate.deleteMany({});
  await prisma.room.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.passwordResetToken.deleteMany({});
  await prisma.inventory.deleteMany({});
  await prisma.supplier.deleteMany({});
  await prisma.staff.deleteMany({});

  console.log('Database cleaned. Seeding new data...');

  // 2. Create Staff Accounts
  const adminPasswordHash = await bcrypt.hash('adminpassword', 10);
  const managerPasswordHash = await bcrypt.hash('managerpassword', 10);
  const receptionPasswordHash = await bcrypt.hash('receptionpassword', 10);
  const cookPasswordHash = await bcrypt.hash('cookpassword', 10);
  const cleanerPasswordHash = await bcrypt.hash('cleanerpassword', 10);

  const admin = await prisma.staff.create({
    data: {
      staff_id: 'STF001',
      username: 'admin',
      password_hash: adminPasswordHash,
      role: Role.Owner,
      first_name: 'John',
      last_name: 'Doe',
      name: 'John Doe',
      department: 'Management',
      contact_number: '1234567890',
      email: 'owner@hotel.com',
      email_verified: true,
      salary: 5000.0,
    },
  });

  const manager = await prisma.staff.create({
    data: {
      staff_id: 'STF002',
      username: 'manager1',
      password_hash: managerPasswordHash,
      role: Role.Manager,
      first_name: 'Jane',
      last_name: 'Smith',
      name: 'Jane Smith',
      department: 'Management',
      contact_number: '0987654321',
      email: 'manager@hotel.com',
      email_verified: true,
      salary: 3500.0,
    },
  });

  const receptionist = await prisma.staff.create({
    data: {
      staff_id: 'STF003',
      username: 'reception1',
      password_hash: receptionPasswordHash,
      role: Role.Receptionist,
      first_name: 'Alice',
      last_name: 'Brown',
      name: 'Alice Brown',
      department: 'Reception',
      contact_number: '5551234567',
      email: 'reception@hotel.com',
      email_verified: true,
      salary: 2000.0,
    },
  });

  const cooker = await prisma.staff.create({
    data: {
      staff_id: 'STF004',
      username: 'cook1',
      password_hash: cookPasswordHash,
      role: Role.Cooker,
      first_name: 'Chef',
      last_name: 'Gordon',
      name: 'Chef Gordon',
      department: 'Kitchen',
      contact_number: '5559876543',
      email: 'cook@hotel.com',
      email_verified: true,
      salary: 2200.0,
    },
  });

  const cleaner = await prisma.staff.create({
    data: {
      staff_id: 'STF005',
      username: 'cleaner1',
      password_hash: cleanerPasswordHash,
      role: Role.Cleaner,
      first_name: 'Sarah',
      last_name: 'Connor',
      name: 'Sarah Connor',
      department: 'Cleaning',
      contact_number: '5550001111',
      email: 'cleaner@hotel.com',
      email_verified: true,
      salary: 1800.0,
    },
  });

  console.log('Staff records created successfully.');

  // Create matching Better Auth credential (Account) rows so each seeded
  // staff member can sign in with email/password. "local:credential" mirrors
  // Better Auth's own synthetic issuer for the built-in credential provider.
  const seededStaff = [
    { staff: admin, passwordHash: adminPasswordHash },
    { staff: manager, passwordHash: managerPasswordHash },
    { staff: receptionist, passwordHash: receptionPasswordHash },
    { staff: cooker, passwordHash: cookPasswordHash },
    { staff: cleaner, passwordHash: cleanerPasswordHash },
  ];

  await prisma.account.createMany({
    data: seededStaff.map(({ staff, passwordHash }) => ({
      account_id: staff.id,
      provider_id: 'credential',
      issuer: 'local:credential',
      user_id: staff.id,
      password: passwordHash,
    })),
  });

  console.log('Better Auth credential accounts created successfully.');

  // 3. Create Suppliers & Inventory
  const supplierA = await prisma.supplier.create({
    data: {
      supplier_id: 'SUP001',
      name: 'Fresh Food Distributors',
      contact: '+1 234 567 8901',
    },
  });

  const supplierB = await prisma.supplier.create({
    data: {
      supplier_id: 'SUP002',
      name: 'Linen & Cleaning Supplies Ltd',
      contact: '+1 987 654 3210',
    },
  });

  await prisma.inventory.createMany({
    data: [
      { name: 'Coffee Beans (kg)', stock_qty: 50, reorder_level: 10, supplier_id: supplierA.supplier_id },
      { name: 'Flour (kg)', stock_qty: 100, reorder_level: 20, supplier_id: supplierA.supplier_id },
      { name: 'Bed Sheets (King)', stock_qty: 30, reorder_level: 5, supplier_id: supplierB.supplier_id },
      { name: 'All-purpose Cleaner (L)', stock_qty: 15, reorder_level: 5, supplier_id: supplierB.supplier_id },
    ],
  });

  console.log('Suppliers & Inventory created successfully.');

  // 4. Create Room Rates (Base Rates)
  await prisma.roomRate.createMany({
    data: [
      { room_type: 'Standard', rate_name: 'Base Standard Rate', price: 100.00, created_by: admin.staff_id },
      { room_type: 'Deluxe', rate_name: 'Base Deluxe Rate', price: 180.00, created_by: admin.staff_id },
      { room_type: 'Suite', rate_name: 'Base Suite Rate', price: 350.00, created_by: admin.staff_id },
    ],
  });

  console.log('Room Rates initialized.');

  // 5. Create 10 Rooms across 2 Floors
  await prisma.room.createMany({
    data: [
      // Floor 1
      { room_number: '101', room_type: 'Standard', floor: 1, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning'] },
      { room_number: '102', room_type: 'Standard', floor: 1, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning'] },
      { room_number: '103', room_type: 'Standard', floor: 1, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning'] },
      { room_number: '104', room_type: 'Deluxe', floor: 1, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning', 'Mini Fridge'] },
      { room_number: '105', room_type: 'Deluxe', floor: 1, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning', 'Mini Fridge'] },
      
      // Floor 2
      { room_number: '201', room_type: 'Standard', floor: 2, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning'] },
      { room_number: '202', room_type: 'Deluxe', floor: 2, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning', 'Mini Fridge', 'Balcony'] },
      { room_number: '203', room_type: 'Deluxe', floor: 2, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning', 'Mini Fridge', 'Balcony'] },
      { room_number: '204', room_type: 'Suite', floor: 2, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning', 'Mini Fridge', 'Balcony', 'Bathtub', 'Living Area'] },
      { room_number: '205', room_type: 'Suite', floor: 2, status: RoomStatus.Available, amenities: ['TV', 'WiFi', 'Air Conditioning', 'Mini Fridge', 'Balcony', 'Bathtub', 'Living Area'] },
    ],
  });

  console.log('Rooms initialized.');

  // 6. Create Menu Items
  await prisma.menuItem.createMany({
    data: [
      { name: 'House Blend Coffee', category: 'Beverages', price: 4.50 },
      { name: 'Fresh Orange Juice', category: 'Beverages', price: 5.00 },
      { name: 'Club Sandwich with Fries', category: 'Main Course', price: 14.00 },
      { name: 'Penne Arrabbiata Pasta', category: 'Main Course', price: 16.50 },
      { name: 'Classic Caesar Salad', category: 'Salads/Starters', price: 12.00 },
      { name: 'Chocolate Fudge Cake', category: 'Desserts', price: 8.50 },
    ],
  });

  console.log('Menu Items populated.');

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
