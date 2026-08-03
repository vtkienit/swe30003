import { authorizedRequest } from "./apiClient";

export type Invoice = {
  id: number;
  orderId: number;
  customerId: number;
  customerName: string;
  totalAmount: number;
  status: "PENDING" | "PAID";
  issuedAt: string;
  paymentId: number | null;
  paymentAmount: number | null;
  paymentMethod: "CASH" | "CARD" | null;
  paymentStatus: "SUCCESS" | "FAILED" | null;
  paymentDate: string | null;
};

// Load invoices owned by the current customer
export function getMyInvoices(token: string, signal?: AbortSignal) {
  return authorizedRequest<Invoice[]>("/api/invoices/my", token, { signal });
}

// Submit one simulated invoice payment
export function payInvoice(invoiceId: number, paymentMethod: "CASH" | "CARD", token: string) {
  return authorizedRequest<Invoice>(
    `/api/invoices/${invoiceId}/payment?paymentMethod=${paymentMethod}`,
    token,
    { method: "POST" },
  );
}
