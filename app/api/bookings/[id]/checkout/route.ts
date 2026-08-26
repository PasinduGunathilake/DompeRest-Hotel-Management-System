import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { processCheckoutTransaction } from "@/lib/checkout-service";
import { generateInvoicePDF } from "@/lib/invoice-service";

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

    // Execute the transaction logic via the service
    let checkoutData;
    try {
      checkoutData = await processCheckoutTransaction({
        bookingId: id,
        roomCharges: parseFloat(room_charges),
        foodCharges: parseFloat(food_charges),
        otherCharges: parseFloat(other_charges || 0),
        discount: parseFloat(discount || 0),
        grandTotal: parseFloat(grand_total),
        paymentMethod: payment_method,
        referenceNumber: reference_number,
        staffId: session.user.staff_id
      });
    } catch (err: any) {
      if (err.message === "Booking not found") {
        return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      }
      if (err.message === "Booking is not active") {
        return NextResponse.json({ error: "Booking is not active" }, { status: 400 });
      }
      throw err;
    }

    const { booking, checkoutResult, advancePaid, balanceDue, refundDue } = checkoutData;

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

    // Generate Invoice PDF via the service
    const pdfBase64 = generateInvoicePDF({
      billId: checkoutResult.bill.bill_id,
      bookingId: booking.booking_id,
      guestName: booking.guest.name,
      guestPhone: booking.guest.phone,
      roomNumber: booking.room.room_number,
      roomType: booking.room.room_type,
      roomCharges: parseFloat(room_charges),
      foodCharges: parseFloat(food_charges),
      otherCharges: parseFloat(other_charges || 0),
      discount: parseFloat(discount || 0),
      grandTotal: parseFloat(grand_total),
      advancePaid,
      balanceDue,
      paymentMethod: payment_method,
      referenceNumber: reference_number
    });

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
      advancePaid,
      balanceDue,
      refundDue,
      pdf: pdfBase64
    });
  } catch (error) {
    console.error("Checkout operation failed:", error);
    return NextResponse.json({ error: "Checkout transaction failed" }, { status: 500 });
  }
}
