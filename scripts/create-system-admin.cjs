/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS provisioning script. */
const { loadEnvConfig } = require('@next/env');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { randomBytes, randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

loadEnvConfig(process.cwd());

async function main() {
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set('pgbouncer', 'true');
  url.searchParams.set('connect_timeout', '15');
  const prisma = new PrismaClient({ datasources: { db: { url: url.toString() } } });
  try {
    if (process.argv.includes('--apply-schema')) {
      // This additive change preserves every existing account and hotel record.
      const sql = readFileSync(join(__dirname, '../prisma/changes/add-system-admin.sql'), 'utf8');
      await prisma.$executeRawUnsafe(sql);
    }

    const username = process.env.SYSTEM_ADMIN_USERNAME || 'sysadmin';
    const email = process.env.SYSTEM_ADMIN_EMAIL || 'sysadmin@hotel.local';
    const existing = await prisma.staff.findUnique({ where: { username } });
    if (existing) {
      if (existing.role !== 'SystemAdmin' || !existing.is_active) {
        throw new Error('This username belongs to another role or an inactive account. Choose SYSTEM_ADMIN_USERNAME explicitly.');
      }
      console.log(`System Administrator ${username} already exists. Its password and profile were preserved.`);
      return;
    }
    if (await prisma.staff.findUnique({ where: { email } })) {
      throw new Error('Email is already registered. Set SYSTEM_ADMIN_EMAIL to a different address.');
    }

    const password = process.env.SYSTEM_ADMIN_PASSWORD || randomBytes(18).toString('base64url');
    if (password.length < 12) throw new Error('SYSTEM_ADMIN_PASSWORD must have at least 12 characters.');
    const passwordHash = await bcrypt.hash(password, 12);
    const staffId = `SYS-${randomUUID()}`;
    await prisma.$transaction(async (tx) => {
      await tx.staff.create({ data: {
        staff_id: staffId,
        username,
        password_hash: passwordHash,
        role: 'SystemAdmin',
        first_name: 'System',
        last_name: 'Administrator',
        department: 'System Administration',
        contact_number: '',
        email,
        salary: 0,
        is_active: true,
      } });
      await tx.auditLog.create({ data: {
        staff_id: staffId,
        action: 'BOOTSTRAP_SYSTEM_ADMIN',
        target_type: 'Staff',
        target_id: staffId,
        new_value: { username, role: 'SystemAdmin' },
      } });
    });

    console.log(`System Administrator created.\nUsername: ${username}\nPassword: ${password}\nSign in at /login; your dashboard is /system-admin.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  // Avoid exposing connection strings from database initialization errors.
  console.error(error.name?.startsWith('Prisma') ? `Administrator setup failed (${error.code || error.name}). Check database connectivity and schema.` : error.message);
  process.exitCode = 1;
});
