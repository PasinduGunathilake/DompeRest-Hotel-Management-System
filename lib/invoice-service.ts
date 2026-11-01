import { jsPDF } from "jspdf";

export interface InvoiceData {
  billId: string;
  bookingId: string;
  guestName: string;
  guestPhone: string;
  roomNumber: string;
  roomType: string;
  roomCharges: number;
  foodCharges: number;
  otherCharges: number;
  discount: number;
  grandTotal: number;
  advancePaid: number;
  balanceDue: number;
  paymentMethod: string;
  referenceNumber?: string | null;
}

export function generateInvoicePDF(data: InvoiceData): string {
  const doc = new jsPDF();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("GRAND HOTEL INVOICE", 14, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Invoice ID: ${data.billId}`, 14, 30);
  doc.text(`Booking ID: ${data.bookingId}`, 14, 36);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 42);

  doc.setFont("helvetica", "bold");
  doc.text("GUEST DETAILS", 14, 52);
  doc.setFont("helvetica", "normal");
  doc.text(`Name: ${data.guestName}`, 14, 58);
  doc.text(`Phone: ${data.guestPhone}`, 14, 64);
  doc.text(`Room: ${data.roomNumber} (${data.roomType})`, 14, 70);

  doc.setFont("helvetica", "bold");
  doc.text("BILL SUMMARY", 14, 82);
  doc.setFont("helvetica", "normal");
  doc.text(`Room Charges: Rs. ${data.roomCharges.toFixed(2)}`, 14, 88);
  doc.text(`Food Orders Charges: Rs. ${data.foodCharges.toFixed(2)}`, 14, 94);
  doc.text(`Other Charges: Rs. ${data.otherCharges.toFixed(2)}`, 14, 100);
  doc.text(`Discount Applied: -Rs. ${data.discount.toFixed(2)}`, 14, 106);

  doc.setFont("helvetica", "bold");
  doc.text(`Grand Total: Rs. ${data.grandTotal.toFixed(2)}`, 14, 116);
  
  if (data.advancePaid > 0) {
    doc.text(`Advance Deposit Paid: -Rs. ${data.advancePaid.toFixed(2)}`, 14, 122);
    doc.text(`Balance Settled at Checkout: Rs. ${data.balanceDue.toFixed(2)}`, 14, 128);
  } else {
    doc.text(`Balance Settled at Checkout: Rs. ${data.balanceDue.toFixed(2)}`, 14, 122);
  }
  
  doc.text(`Payment Method: ${data.paymentMethod.toUpperCase()}`, 14, 134);
  
  if (data.referenceNumber) {
    doc.text(`Receipt Reference: ${data.referenceNumber}`, 14, 140);
  }

  doc.setFont("helvetica", "italic");
  doc.text("Thank you for your stay!", 14, 142);

  return doc.output("datauristring");
}
