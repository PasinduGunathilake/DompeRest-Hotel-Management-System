import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const body = await request.json();
    const { amount, method, type, reference_no, reason } = body;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json(
        { error: "Deposit amount must be a positive number" },
        { status: 400 }
      );
    }

    const validMethods = ["cash", "card", "qr", "transfer"];
    if (!method || !validMethods.includes(method)) {
      return NextResponse.json(
        { error: "Invalid payment method. Allowed: cash, card, qr, transfer" },
        { status: 400 }
      );
    }

    // Fetch booking
    const booking = await prisma.booking.findUnique({
      where: { booking_id: id },
      include: { guest: true, room: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking record not found" }, { status: 404 });
    }

    const isRefund = type === "refund";

    let transactionResult;
    try {
      transactionResult = await prisma.$transaction(async (tx: any) => {
        const existingPayments = await tx.payment.findMany({
          where: { booking_id: id },
        });

        const currentNet = existingPayments.reduce(
          (sum: number, p: any) => sum + (Number(p.amount) - Number(p.refund_amount)),
          0
        );

        if (isRefund && parsedAmount > currentNet) {
          throw new Error(`EXCEEDS_NET_DEPOSIT:${currentNet.toFixed(2)}`);
        }

        const newPayment = await tx.payment.create({
          data: {
            booking_id: id,
            amount: isRefund ? 0 : parsedAmount,
            method,
            reference_no: reference_no || null,
            status: isRefund ? "refunded" : "paid",
            refund_amount: isRefund ? parsedAmount : 0,
            refund_reason: isRefund ? reason || "Advance/Security Deposit Refund" : null,
            processed_by: session.user.staff_id,
          },
        });

        const finalNet = isRefund
          ? currentNet - parsedAmount
          : currentNet + parsedAmount;

        return { payment: newPayment, netAdvancePaid: finalNet };
      });
    } catch (err: any) {
      if (err?.message?.startsWith("EXCEEDS_NET_DEPOSIT:")) {
        const currentNetStr = err.message.split(":")[1];
        return NextResponse.json(
          { error: `Refund amount (Rs. ${parsedAmount.toFixed(2)}) exceeds current net deposit (Rs. ${currentNetStr})` },
          { status: 400 }
        );
      }
      throw err;
    }

    const { payment, netAdvancePaid } = transactionResult;

    await logAction({
      staffId: session.user.staff_id,
      action: isRefund ? "RECORD_SECURITY_REFUND" : "RECORD_ADVANCE_DEPOSIT",
      targetType: "Payment",
      targetId: payment.payment_id,
      newValue: {
        booking_id: id,
        amount: parsedAmount,
        type: isRefund ? "refund" : "advance",
        method,
        netAdvancePaid,
      },
    });

    return NextResponse.json({
      message: isRefund
        ? `Successfully recorded refund of Rs. ${parsedAmount.toFixed(2)}`
        : `Successfully recorded advance deposit of Rs. ${parsedAmount.toFixed(2)}`,
      payment,
      netAdvancePaid,
    });
  } catch (err) {
    console.error("Failed to log deposit transaction:", err);
    return NextResponse.json(
      { error: "Failed to record deposit payment" },
      { status: 500 }
    );
  }
}

