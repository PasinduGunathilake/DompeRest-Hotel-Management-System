import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { generateInvoicePDF, InvoiceData } from "@/lib/invoice-service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ billId: string }> | { billId: string } }
) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const resolvedParams = await params;
    const { billId } = resolvedParams;

    const bill = await prisma.bill.findUnique({
      where: { bill_id: billId },
      include: {
        booking: {
          include: {
            guest: true,
            room: true,
            food_orders: {
              where: { status: { not: "cancelled" } },
              include: {
                items: {
                  include: {
                    menu_item: true,
                  },
                },
              },
            },
            payments: true,
          },
        },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill record not found" }, { status: 404 });
    }

    const booking = bill.booking;
    const payments = booking.payments;

    const advancePaid = payments.reduce(
      (sum: number, p: any) => sum + (Number(p.amount) - Number(p.refund_amount)),
      0
    );

    const roomCharges = Number(bill.room_charges);
    const foodCharges = Number(bill.food_charges);
    const otherCharges = Number(bill.other_charges);
    const discount = Number(bill.discount);
    const grandTotal = Number(bill.total_amount);

    const balanceDue = Math.max(0, grandTotal - advancePaid);
    const lastPayment = payments[payments.length - 1];

    const invoiceData: InvoiceData = {
      billId: bill.bill_id,
      bookingId: booking.booking_id,
      guestName: booking.guest.name,
      guestPhone: booking.guest.phone,
      roomNumber: booking.room.room_number,
      roomType: booking.room.room_type,
      roomCharges,
      foodCharges,
      otherCharges,
      discount,
      grandTotal,
      advancePaid,
      balanceDue,
      paymentMethod: lastPayment?.method || "cash",
      referenceNumber: lastPayment?.reference_no || null,
    };

    const pdfDataUri = generateInvoicePDF(invoiceData);
    const base64Data = pdfDataUri
      .replace(/^data:application\/pdf;filename=generated\.pdf;base64,/, "")
      .replace(/^data:application\/pdf;base64,/, "");

    const pdfBuffer = Buffer.from(base64Data, "base64");

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Invoice-${bill.bill_id.slice(0, 8)}.pdf"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (err) {
    console.error("Failed to generate PDF for bill:", err);
    return NextResponse.json({ error: "Failed to generate PDF invoice" }, { status: 500 });
  }
}
