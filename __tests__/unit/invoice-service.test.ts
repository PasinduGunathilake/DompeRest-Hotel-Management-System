import { describe, expect, it, vi } from "vitest";
import { generateInvoicePDF } from "../../lib/invoice-service";

vi.mock("jspdf", () => {
  return {
    jsPDF: class {
      setFont = vi.fn();
      setFontSize = vi.fn();
      text = vi.fn();
      output = vi.fn(() => "mock-pdf-base64-string");
    }
  };
});

describe("Invoice Service", () => {
  it("generates a base64 PDF string", () => {
    const data = {
      billId: "bill-123",
      bookingId: "book-123",
      guestName: "John Doe",
      guestPhone: "1234567890",
      roomNumber: "101",
      roomType: "Standard",
      roomCharges: 100,
      foodCharges: 50,
      otherCharges: 10,
      discount: 0,
      grandTotal: 160,
      advancePaid: 0,
      balanceDue: 160,
      paymentMethod: "card"
    };

    const pdfString = generateInvoicePDF(data);
    expect(pdfString).toBe("mock-pdf-base64-string");
  });
});
