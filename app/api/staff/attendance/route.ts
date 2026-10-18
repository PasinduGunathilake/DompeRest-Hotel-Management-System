import { hasRole, tracksAttendance } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

// GET: Fetch all attendance sheets (Owner and Manager only)
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (!hasRole(role, ["Owner"]) && role !== "Manager" && role !== "Receptionist") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const staffId = searchParams.get("staff_id");
  const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 100;

  try {
    const whereClause: any = {};
    if (staffId) {
      whereClause.staff_id = staffId;
    }

    const attendanceLogs = await prisma.attendance.findMany({
      where: whereClause,
      include: {
        staff: {
          select: {
            first_name: true,
            last_name: true,
            role: true,
            department: true,
          },
        },
      },
      orderBy: { date: "desc" },
      take: limit,
    });

    return NextResponse.json(attendanceLogs);
  } catch (error) {
    console.error("Failed to fetch attendance logs:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Add or log a manual attendance entry (Receptionist, Manager, Owner)
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (!hasRole(role, ["Owner"]) && role !== "Manager" && role !== "Receptionist") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { staff_id, date, status, clock_in, clock_out } = body;

    let targetStaffId = staff_id || session.user.staff_id;

    // Verify target staff member exists
    const staffMember = await prisma.staff.findUnique({
      where: { staff_id: targetStaffId },
    });

    if (!staffMember) {
      return NextResponse.json({ error: "Target staff member not found" }, { status: 404 });
    }

    if (!tracksAttendance(staffMember.role)) {
      return NextResponse.json({ error: "Owner and System Administrator attendance is not tracked" }, { status: 400 });
    }

    // Set dates
    const logDate = date ? new Date(date) : new Date();
    logDate.setHours(0, 0, 0, 0);

    // Check if attendance already exists for that date
    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        staff_id: targetStaffId,
        date: logDate,
      },
    });

    let attendanceRecord;

    if (existingAttendance) {
      // Update existing record
      const updateData: any = {};
      if (status) updateData.status = status;
      if (clock_in) updateData.clock_in = new Date(clock_in);
      if (clock_out) updateData.clock_out = new Date(clock_out);

      attendanceRecord = await prisma.attendance.update({
        where: { att_id: existingAttendance.att_id },
        data: updateData,
      });

      await logAction({
        staffId: session.user.staff_id,
        action: "UPDATE_ATTENDANCE",
        targetType: "Attendance",
        targetId: existingAttendance.att_id,
        newValue: updateData,
      });
    } else {
      // Create new record
      const isAbsent = (status || "present") === "absent";
      attendanceRecord = await prisma.attendance.create({
        data: {
          staff_id: targetStaffId,
          date: logDate,
          status: status || "present",
          clock_in: isAbsent ? logDate : (clock_in ? new Date(clock_in) : new Date()),
          clock_out: isAbsent ? null : (clock_out ? new Date(clock_out) : null),
        },
      });

      await logAction({
        staffId: session.user.staff_id,
        action: "CREATE_ATTENDANCE",
        targetType: "Attendance",
        targetId: attendanceRecord.att_id,
        newValue: {
          staff_id: targetStaffId,
          date: logDate,
          status: status || "present",
        },
      });
    }

    return NextResponse.json({
      message: "Attendance recorded successfully",
      attendance: attendanceRecord,
    });
  } catch (error) {
    console.error("Failed to record attendance:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
