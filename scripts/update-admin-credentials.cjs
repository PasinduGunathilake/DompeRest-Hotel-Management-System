/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS utility script. */
const { loadEnvConfig } = require('@next/env');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { randomBytes } = require('node:crypto');

loadEnvConfig(process.cwd());

function getArg(flag) {
  const args = process.argv.slice(2);
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
}

async function main() {
  const targetIdentifier = getArg('--user') || process.env.TARGET_USER || 'sysadmin';
  const newPassword = getArg('--password') || process.env.NEW_PASSWORD;
  const newUsername = getArg('--new-username') || process.env.NEW_USERNAME;
  const newEmail = getArg('--new-email') || process.env.NEW_EMAIL;

  let url;
  try {
    url = new URL(process.env.DATABASE_URL);
    url.searchParams.set('pgbouncer', 'true');
    url.searchParams.set('connect_timeout', '15');
  } catch (err) {
    throw new Error('DATABASE_URL is not set or invalid in environment.');
  }

  const prisma = new PrismaClient({ datasources: { db: { url: url.toString() } } });

  try {
    // 1. Locate staff account by username, email, or role
    let staff = await prisma.staff.findFirst({
      where: {
        OR: [
          { username: targetIdentifier },
          { email: targetIdentifier },
        ],
      },
    });

    if (!staff && targetIdentifier.toLowerCase() === 'sysadmin') {
      // Fallback: search for any SystemAdmin account
      staff = await prisma.staff.findFirst({
        where: { role: 'SystemAdmin' },
      });
    }

    if (!staff) {
      console.error(`\n❌ Error: No account found matching "${targetIdentifier}".`);
      console.log('\nAvailable administrative accounts:');
      const admins = await prisma.staff.findMany({
        where: { role: { in: ['SystemAdmin', 'Owner'] } },
        select: { username: true, email: true, role: true },
      });
      console.table(admins);
      console.log('\nUsage:');
      console.log('  node scripts/update-admin-credentials.cjs --user <username> --password <newPassword>');
      process.exitCode = 1;
      return;
    }

    // Determine password
    const finalPassword = newPassword || randomBytes(12).toString('base64url');
    if (finalPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const passwordHash = await bcrypt.hash(finalPassword, 12);

    const updateData = {
      password_hash: passwordHash,
    };

    if (newUsername && newUsername !== staff.username) {
      // Check collision
      const userExists = await prisma.staff.findUnique({ where: { username: newUsername } });
      if (userExists) {
        throw new Error(`Username "${newUsername}" is already taken.`);
      }
      updateData.username = newUsername;
    }

    if (newEmail && newEmail !== staff.email) {
      const emailExists = await prisma.staff.findUnique({ where: { email: newEmail } });
      if (emailExists) {
        throw new Error(`Email "${newEmail}" is already registered.`);
      }
      updateData.email = newEmail;
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.staff.update({
        where: { staff_id: staff.staff_id },
        data: updateData,
      });

      await tx.auditLog.create({
        data: {
          staff_id: staff.staff_id,
          action: 'RESET_CREDENTIALS',
          target_type: 'Staff',
          target_id: staff.staff_id,
          new_value: {
            username: updated.username,
            email: updated.email,
            role: updated.role,
            password_changed: true,
          },
        },
      });
    });

    const resultingUsername = updateData.username || staff.username;
    console.log('\n========================================');
    console.log('✅ Credentials successfully updated!');
    console.log('========================================');
    console.log(`Account Role: ${staff.role}`);
    console.log(`Username:     ${resultingUsername}`);
    console.log(`Password:     ${finalPassword}`);
    if (updateData.email) {
      console.log(`Email:        ${updateData.email}`);
    }
    console.log('========================================');
    console.log('You can now sign in at http://localhost:3000/login\n');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('\n❌ Failed to update credentials:', error.message);
  process.exitCode = 1;
});
