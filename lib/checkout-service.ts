import { prisma } from "@/lib/prisma";
// @ts-ignore
import { PaymentMethod } from "@prisma/client";

export interface CheckoutPayload {
  bookingId: string;
  roomCharges: number;
  foodCharges: number;
  otherCharges: number;
  discount: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  staffId: string;
}

export async function processCheckoutTransaction(payload: CheckoutPayload) {
  const {
    bookingId,
    roomCharges,
    foodCharges,
    otherCharges,
    discount,
    grandTotal,
    paymentMethod,
    referenceNumber,
    staffId
  } = payload;

  const booking = await prisma.booking.findUnique({
    where: { booking_id: bookingId },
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
    throw new Error("Booking not found");
  }

  if (booking.status !== "Checked_In") {
    throw new Error("Booking is not active");
  }

  // Fetch existing advance deposit payments for this booking
  const existingPayments = await prisma.payment.findMany({
    where: { booking_id: bookingId }
  });

  const advancePaid = existingPayments.reduce(
    (sum: number, p: any) => sum + (Number(p.amount) - Number(p.refund_amount)),
    0
  );

  const refundDue = advancePaid > grandTotal ? advancePaid - grandTotal : 0;
  const balanceDue = Math.max(0, grandTotal - advancePaid);

  // Execute checkout updates in a single database transaction
  const checkoutResult = await prisma.$transaction(async (tx: any) => {
    // 1. Create Consolidated Bill
    const bill = await tx.bill.create({
      data: {
        booking_id: bookingId,
        room_charges: roomCharges,
        food_charges: foodCharges,
        other_charges: otherCharges,
        discount: discount,
        total_amount: grandTotal,
        status: "paid"
      }
    });

    // 2. Create Payment Transaction for remaining balance due or excess deposit refund
    let payment = null;
    if (refundDue > 0) {
      payment = await tx.payment.create({
        data: {
          booking_id: bookingId,
          amount: 0,
          method: paymentMethod,
          status: "refunded",
          refund_amount: refundDue,
          refund_reason: "Excess advance deposit settlement refund",
          reference_no: referenceNumber || null,
          processed_by: staffId
        }
      });
    } else {
      payment = await tx.payment.create({
        data: {
          booking_id: bookingId,
          amount: balanceDue,
          method: paymentMethod,
          status: "paid",
          reference_no: referenceNumber || null,
          processed_by: staffId
        }
      });
    }

    // 3. Mark Booking as Checked_Out
    await tx.booking.update({
      where: { booking_id: bookingId },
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
        cleaners.map(async (c: any) => {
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

    return { bill, payment, cleaningTask, assignedCleanerId, advancePaid, balanceDue, refundDue };
  });

  return {
    booking,
    checkoutResult,
    advancePaid,
    balanceDue,
    refundDue
  };
}
