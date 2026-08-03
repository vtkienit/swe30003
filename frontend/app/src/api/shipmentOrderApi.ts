import { authorizedRequest } from "./apiClient";

export type ShipmentOrderInput = {
  offeringId: number;
  pickupAddress: string;
  requestedPickupAt: string;
  deliveryAddress: string;
  weightKg: number;
};

export type ShipmentOrder = ShipmentOrderInput & {
  id: number;
  customerId: number;
  customerName: string;
  offeringName: string;
  offeringOriginCity: string;
  offeringDestinationCity: string;
  offeringPricePerKm: number;
  offeringMaxWeightKg: number;
  branchId: number;
  branchName: string;
  expectedDeliveryAt: string | null;
  distanceKm: number | null;
  estimatedAmount: number | null;
  status: string;
  rejectionReason: string | null;
  orderDate: string;
  processedByStaffId: number | null;
  processedByStaffName: string | null;
};

// Create a new shipment order
export function createShipmentOrder(input: ShipmentOrderInput, token: string) {
  return authorizedRequest<ShipmentOrder>("/api/orders", token, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// Load orders owned by the current customer
export function getMyShipmentOrders(token: string, signal?: AbortSignal) {
  return authorizedRequest<ShipmentOrder[]>("/api/orders/my", token, {
    signal,
  });
}

// Update order details before pricing
export function updateShipmentOrder(orderId: number, input: ShipmentOrderInput, token: string) {
  return authorizedRequest<ShipmentOrder>(`/api/orders/${orderId}`, token, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

// Confirm, cancel or reject one order
export function updateShipmentOrderStatus(
  orderId: number,
  status: "CONFIRMED" | "CANCELLED" | "REJECTED",
  token: string,
  rejectionReason?: string,
) {
  const query = new URLSearchParams({ status });
  if (rejectionReason) query.set("rejectionReason", rejectionReason);

  return authorizedRequest<ShipmentOrder>(
    `/api/orders/${orderId}/status?${query}`,
    token,
    { method: "PATCH" },
  );
}

// Load orders from the staff branch
export function getStaffShipmentOrders(token: string, status?: string, signal?: AbortSignal) {
  const query = status && status !== "ALL" ? `?status=${status}` : "";
  return authorizedRequest<ShipmentOrder[]>(`/api/orders${query}`, token, {
    signal,
  });
}

// Save the price and expected delivery time prepared by staff
export function priceShipmentOrder(
  orderId: number,
  distanceKm: number,
  estimatedAmount: number,
  expectedDeliveryAt: string,
  token: string,
) {
  const query = new URLSearchParams({
    distanceKm: String(distanceKm),
    estimatedAmount: String(estimatedAmount),
    expectedDeliveryAt,
  });
  return authorizedRequest<ShipmentOrder>(
    `/api/orders/${orderId}/pricing?${query}`,
    token,
    { method: "PATCH" },
  );
}
