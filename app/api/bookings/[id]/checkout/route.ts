import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { jsPDF } from "jspdf";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const body = await request.json();
    const {
      room_charges,
      food_charges,
      other_charges,
      discount,
      grand_total,
      payment_method,
      reference_number
    } = body;

    const booking = await prisma.booking.findUnique({
      where: { booking_id: id },
      include: {
        guest: true,
        room: true,
        food_orders: {
          include: {
            items: {
              include: {
                menu_item: true
              }
            }
          }
        }
      }
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.status !== "Checked_In") {
      return NextResponse.json({ error: "Booking is not active" }, { status: 400 });
    }

    // Fetch existing advance deposit payments for this booking
    const existingPayments = await prisma.payment.findMany({
      where: { booking_id: id }
    });

    const advancePaid = existingPayments.reduce(
      (sum, p) => sum + (Number(p.amount) - Number(p.refund_amount)),
      0
    );

    const parsedGrandTotal = parseFloat(grand_total);
    const balanceDue = Math.max(0, parsedGrandTotal - advancePaid);

    // Execute checkout updates in a single database transaction
    const checkoutResult = await prisma.$transaction(async (tx) => {
      // 1. Create Consolidated Bill
      const bill = await tx.bill.create({
        data: {
          booking_id: id,
          room_charges: parseFloat(room_charges),
          food_charges: parseFloat(food_charges),
          other_charges: parseFloat(other_charges || 0),
          discount: parseFloat(discount || 0),
          total_amount: parsedGrandTotal,
          status: "paid"
        }
      });

      // 2. Create Payment Transaction for remaining balance due (if any)
      const payment = await tx.payment.create({
        data: {
          booking_id: id,
          amount: balanceDue,
          method: payment_method,
          status: "paid",
          reference_no: reference_number || null,
          processed_by: session.user.staff_id
        }
      });

      // 3. Mark Booking as Checked_Out
      await tx.booking.update({
        where: { booking_id: id },
        data: { status: "Checked_Out" }
      });

      // 4. Set Room Status to Dirty
      await tx.room.update({
        where: { room_id: booking.room_id },
        data: { status: "Dirty" }
      });

      // 5. Auto-Cleaner Task Assignment
      // Find all staff who are Cleaners
      const cleaners = await tx.staff.findMany({
        where: { role: "Cleaner" }
      });

      let assignedCleanerId: string | null = null;
      let noteMsg = "Awaiting cleaner assignment.";

      if (cleaners.length > 0) {
        const counts = await Promise.all(
          cleaners.map(async (c) => {
            const activeCount = await tx.cleaningTask.count({
              where: {
                assigned_to: c.staff_id,
                status: { in: ["assigned", "in_progress"] }
              }
            });
            return { staff_id: c.staff_id, count: activeCount };
          })
        );

        counts.sort((a, b) => a.count - b.count);
        assignedCleanerId = counts[0].staff_id;
        noteMsg = `Auto-assigned to cleaner.`;
      }

      const cleaningTask = await tx.cleaningTask.create({
        data: {
          room_id: booking.room_id,
          assigned_to: assignedCleanerId,
          status: assignedCleanerId ? "assigned" : "pending",
          priority: 1, // Normal
          notes: `Automated task created on checkout. ${noteMsg}`
        }
      });

      return { bill, payment, cleaningTask, assignedCleanerId, advancePaid, balanceDue };
    });

    // Notify cleaner if auto-assigned
    if (checkoutResult.assignedCleanerId) {
      await createNotification({
        recipientId: checkoutResult.assignedCleanerId,
        type: "CLEANING_ASSIGNED",
        title: "New Cleaning Task",
        message: `You have been assigned to clean Room ${booking.room.room_number}.`,
        link: "/cleaner"
      });
    }

    // Generate Invoice PDF
    const doc = new jsPDF();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("GRAND HOTEL INVOICE", 14, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Invoice ID: ${checkoutResult.bill.bill_id}`, 14, 30);
    doc.text(`Booking ID: ${booking.booking_id}`, 14, 36);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 42);

    doc.setFont("helvetica", "bold");
    doc.text("GUEST DETAILS", 14, 52);
    doc.setFont("helvetica", "normal");
    doc.text(`Name: ${booking.guest.name}`, 14, 58);
    doc.text(`Phone: ${booking.guest.phone}`, 14, 64);
    doc.text(`Room: ${booking.room.room_number} (${booking.room.room_type})`, 14, 70);

    doc.setFont("helvetica", "bold");
    doc.text("BILL SUMMARY", 14, 82);
    doc.setFont("helvetica", "normal");
    doc.text(`Room Charges: $${parseFloat(room_charges).toFixed(2)}`, 14, 88);
    doc.text(`Food Orders Charges: $${parseFloat(food_charges).toFixed(2)}`, 14, 94);
    doc.text(`Other Charges: $${parseFloat(other_charges || 0).toFixed(2)}`, 14, 100);
    doc.text(`Discount Applied: -$${parseFloat(discount || 0).toFixed(2)}`, 14, 106);

    doc.setFont("helvetica", "bold");
    doc.text(`Grand Total: $${parsedGrandTotal.toFixed(2)}`, 14, 116);
    if (advancePaid > 0) {
      doc.text(`Advance Deposit Paid: -$${advancePaid.toFixed(2)}`, 14, 122);
      doc.text(`Balance Settled at Checkout: $${balanceDue.toFixed(2)}`, 14, 128);
    } else {
      doc.text(`Balance Settled at Checkout: $${balanceDue.toFixed(2)}`, 14, 122);
    }
    doc.text(`Payment Method: ${payment_method.toUpperCase()}`, 14, 134);
    if (reference_number) {
      doc.text(`Receipt Reference: ${reference_number}`, 14, 140);
    }

    doc.setFont("helvetica", "italic");
    doc.text("Thank you for your stay!", 14, 142);

    const pdfBase64 = doc.output("datauristring");

    await logAction({
      staffId: session.user.staff_id,
      action: "PROCESS_CHECKOUT",
      targetType: "Booking",
      targetId: id,
      newValue: checkoutResult
    });

    return NextResponse.json({
      success: true,
      bill: checkoutResult.bill,
      pdf: pdfBase64
    });
  } catch (error) {
    console.error("Checkout operation failed:", error);
    return NextResponse.json({ error: "Checkout transaction failed" }, { status: 500 });
  }
}
