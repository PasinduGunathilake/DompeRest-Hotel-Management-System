// @ts-ignore
import { PrismaClient, Role, RoomStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    },
  },
});

async function main() {
  console.log('Starting seeding database...');

  // 1. Clean existing records (optional but useful for fresh seed)
  // Delete in reverse order of relationships to prevent foreign key errors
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
      first_name: 'Jayanthi',
      last_name: 'Perera',
      department: 'Management',
      contact_number: '0771234567',
      email: 'jayanthiperera23@gmail.com',
      salary: 250000.0,
    },
  });

  const manager = await prisma.staff.create({
    data: {
      staff_id: 'STF002',
      username: 'manager1',
      password_hash: managerPasswordHash,
      role: Role.Manager,
      first_name: 'Kasun',
      last_name: 'Fernando',
      department: 'Management',
      contact_number: '0719876543',
      email: 'kasun.fernando@hotel.lk',
      salary: 145000.0,
    },
  });

  const receptionist = await prisma.staff.create({
    data: {
      staff_id: 'STF003',
      username: 'reception1',
      password_hash: receptionPasswordHash,
      role: Role.Receptionist,
      first_name: 'Dilani',
      last_name: 'Silva',
      department: 'Reception',
      contact_number: '0765551234',
      email: 'dilani.silva@hotel.lk',
      salary: 65000.0,
    },
  });

  const cooker = await prisma.staff.create({
    data: {
      staff_id: 'STF004',
      username: 'cook1',
      password_hash: cookPasswordHash,
      role: Role.Cooker,
      first_name: 'Ruwan',
      last_name: 'Bandara',
      department: 'Kitchen',
      contact_number: '0704321987',
      email: 'ruwan.bandara@hotel.lk',
      salary: 85000.0,
    },
  });

  const cleaner = await prisma.staff.create({
    data: {
      staff_id: 'STF005',
      username: 'cleaner1',
      password_hash: cleanerPasswordHash,
      role: Role.Cleaner,
      first_name: 'Nimali',
      last_name: 'Rajapaksa',
      department: 'Cleaning',
      contact_number: '0782223344',
      email: 'nimali.rajapaksa@hotel.lk',
      salary: 48000.0,
    },
  });

  console.log('Staff records created successfully.');

  // 3. Create Suppliers & Inventory
  const supplierA = await prisma.supplier.create({
    data: {
      supplier_id: 'SUP001',
      name: 'Lanka Fresh Foods & Distributors (Pvt) Ltd',
      contact: '+94 11 234 5678',
    },
  });

  const supplierB = await prisma.supplier.create({
    data: {
      supplier_id: 'SUP002',
      name: 'Ceylon Linen & Hospitality Supplies',
      contact: '+94 11 287 6543',
    },
  });

  await prisma.inventory.createMany({
    data: [
      { name: 'Ceylon Tea & Coffee Beans (kg)', stock_qty: 50, reorder_level: 10, supplier_id: supplierA.supplier_id },
      { name: 'Prima Wheat Flour (kg)', stock_qty: 100, reorder_level: 20, supplier_id: supplierA.supplier_id },
      { name: 'Samba Rice (kg)', stock_qty: 150, reorder_level: 25, supplier_id: supplierA.supplier_id },
      { name: 'Bed Sheets - King Size', stock_qty: 30, reorder_level: 5, supplier_id: supplierB.supplier_id },
      { name: 'All-purpose Disinfectant Cleaner (L)', stock_qty: 15, reorder_level: 5, supplier_id: supplierB.supplier_id },
    ],
  });

  console.log('Suppliers & Inventory created successfully.');

  // 4. Create Room Rates (Base Rates in LKR)
  await prisma.roomRate.createMany({
    data: [
      { room_type: 'Standard', rate_name: 'Base Standard Rate', price: 15000.00, created_by: admin.staff_id },
      { room_type: 'Deluxe', rate_name: 'Base Deluxe Rate', price: 28000.00, created_by: admin.staff_id },
      { room_type: 'Suite', rate_name: 'Base Suite Rate', price: 55000.00, created_by: admin.staff_id },
    ],
  });

  console.log('Room Rates initialized.');

  // 5. Create 10 Rooms across 2 Floors
  await prisma.room.createMany({
    data: [
      // Floor 1
      { room_number: '101', room_type: 'Standard', floor: 1, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Ceylon Tea/Coffee Maker'] },
      { room_number: '102', room_type: 'Standard', floor: 1, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Ceylon Tea/Coffee Maker'] },
      { room_number: '103', room_type: 'Standard', floor: 1, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Ceylon Tea/Coffee Maker'] },
      { room_number: '104', room_type: 'Deluxe', floor: 1, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Mini Fridge', 'Ceylon Tea/Coffee Maker'] },
      { room_number: '105', room_type: 'Deluxe', floor: 1, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Mini Fridge', 'Ceylon Tea/Coffee Maker'] },
      
      // Floor 2
      { room_number: '201', room_type: 'Standard', floor: 2, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Ceylon Tea/Coffee Maker'] },
      { room_number: '202', room_type: 'Deluxe', floor: 2, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Mini Fridge', 'Private Balcony'] },
      { room_number: '203', room_type: 'Deluxe', floor: 2, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Mini Fridge', 'Private Balcony'] },
      { room_number: '204', room_type: 'Suite', floor: 2, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Mini Fridge', 'Sea/Garden View Balcony', 'Bathtub', 'Living Area'] },
      { room_number: '205', room_type: 'Suite', floor: 2, status: RoomStatus.Available, amenities: ['PeoTV', 'SLT Fibre WiFi', 'Air Conditioning', 'Hot Water', 'Mini Fridge', 'Sea/Garden View Balcony', 'Bathtub', 'Living Area'] },
    ],
  });

  console.log('Rooms initialized.');

  // 6. Create Menu Items (Prices in LKR)
  await prisma.menuItem.createMany({
    data: [
      { name: 'Pot of Pure Ceylon Black Tea', category: 'Beverages', price: 650.00 },
      { name: 'Fresh King Coconut (Thambili)', category: 'Beverages', price: 450.00 },
      { name: 'Fresh Papaya & Lime Juice', category: 'Beverages', price: 850.00 },
      { name: 'Sri Lankan Rice & Curry (Chicken/Fish)', category: 'Main Course', price: 2400.00 },
      { name: 'Seafood Kottu Roti with Gravy', category: 'Main Course', price: 2800.00 },
      { name: 'Club Sandwich with French Fries', category: 'Main Course', price: 2200.00 },
      { name: 'Hot Butter Cuttlefish', category: 'Salads/Starters', price: 2600.00 },
      { name: 'Classic Caesar Salad', category: 'Salads/Starters', price: 1850.00 },
      { name: 'Traditional Sri Lankan Watalappan', category: 'Desserts', price: 1100.00 },
      { name: 'Curd & Kithul Treacle', category: 'Desserts', price: 950.00 },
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
