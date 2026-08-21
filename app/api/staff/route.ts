import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { logAction } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

// GET: List all staff (Owners, Managers, and Receptionists)
export async function GET() {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  const role = session.user.role;
  const showSensitiveData = role === "Owner" || role === "Manager";

  try {
    const staffList = await prisma.staff.findMany({
      select: {
        staff_id: true,
        username: true,
        role: true,
        first_name: true,
        last_name: true,
        hire_date: true,
        department: true,
        contact_number: true,
        email: true,
        salary: showSensitiveData,
        is_active: true,
      },
      orderBy: { hire_date: "desc" },
    });

    return NextResponse.json(staffList);
  } catch (err) {
    console.error("Failed to fetch staff directory:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Add new staff member
export async function POST(req: Request) {
  const { session, error } = await requireRole(["Owner", "Manager"]);
  if (error) return error;

  const currentUserRole = session.user.role;

  try {
    const body = await req.json();
    const {
      username,
      password,
      role,
      first_name,
      last_name,
      department,
      contact_number,
      email,
      salary,
    } = body;

    // Validate inputs
    if (
      !username ||
      !password ||
      !role ||
      !first_name ||
      !last_name ||
      !department ||
      !contact_number ||
      !email ||
      salary === undefined
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Role restriction rule validation:
    // - Owner can add any role.
    // - Manager can ONLY add Receptionist, Cooker, Cleaner.
    if (currentUserRole === "Manager") {
      if (role === "Owner" || role === "Manager") {
        return NextResponse.json(
          { error: "Managers cannot create Owner or Manager accounts." },
          { status: 403 }
        );
      }
    }

    // Check unique constraints
    const existingUsername = await prisma.staff.findUnique({ where: { username } });
    if (existingUsername) {
      return NextResponse.json({ error: "Username is already taken" }, { status: 400 });
    }

    const existingEmail = await prisma.staff.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json({ error: "Email is already registered" }, { status: 400 });
    }

    // Generate unique staff ID
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const staffId = `STF${randomSuffix}`;

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create staff member
    const newStaff = await prisma.staff.create({
      data: {
        staff_id: staffId,
        username,
        password_hash: passwordHash,
        role,
        first_name,
        last_name,
        name: `${first_name} ${last_name}`,
        department,
        contact_number,
        email,
        email_verified: true, // admin-provisioned account, not self-registered
        salary: parseFloat(salary),
        is_active: true,
      },
    });

    // Create the matching Better Auth credential row so the new staff member
    // can sign in with email/password. "local:credential" mirrors Better
    // Auth's own synthetic issuer for the built-in credential provider.
    await prisma.account.create({
      data: {
        account_id: newStaff.id,
        provider_id: "credential",
        issuer: "local:credential",
        user_id: newStaff.id,
        password: passwordHash,
      },
    });

    // Log audit trail
    await logAction({
      staffId: session.user.staff_id,
      action: "CREATE_STAFF",
      targetType: "Staff",
      targetId: staffId,
      newValue: {
        username,
        role,
        first_name,
        last_name,
        department,
        email,
      },
    });

    return NextResponse.json({
      message: "Staff member created successfully",
      staff_id: newStaff.staff_id,
    });
  } catch (error) {
    console.error("Failed to create staff member:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
