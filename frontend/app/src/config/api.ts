const configuredApiUrl = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const API_URL = configuredApiUrl.replace(/\/$/, "");

export type ShipmentOffering = {
  id: number;
  branchId: number;
  branchName: string;
  name: string;
  description: string;
  originCity: string;
  destinationCity: string;
  pricePerKm: number;
  maxWeightKg: number;
};

export async function getShipmentOfferings(signal?: AbortSignal) {
  const response = await fetch(`${API_URL}/api/offerings`, { signal });
  if (!response.ok) throw new Error("Cannot load shipment offerings");
  return response.json() as Promise<ShipmentOffering[]>;
}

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

async function authorizedRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {},
) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

export function createShipmentOrder(input: ShipmentOrderInput, token: string) {
  return authorizedRequest<ShipmentOrder>("/api/orders", token, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getMyShipmentOrders(token: string, signal?: AbortSignal) {
  return authorizedRequest<ShipmentOrder[]>("/api/orders/my", token, {
    signal,
  });
}

export function updateShipmentOrder(
  orderId: number,
  input: ShipmentOrderInput,
  token: string,
) {
  return authorizedRequest<ShipmentOrder>(`/api/orders/${orderId}`, token, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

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

export function getStaffShipmentOrders(
  token: string,
  status?: string,
  signal?: AbortSignal,
) {
  const query = status && status !== "ALL" ? `?status=${status}` : "";
  return authorizedRequest<ShipmentOrder[]>(`/api/orders${query}`, token, {
    signal,
  });
}

export function priceShipmentOrder(
  orderId: number,
  distanceKm: number,
  expectedDeliveryAt: string,
  token: string,
) {
  const query = new URLSearchParams({
    distanceKm: String(distanceKm),
    expectedDeliveryAt,
  });
  return authorizedRequest<ShipmentOrder>(
    `/api/orders/${orderId}/pricing?${query}`,
    token,
    { method: "PATCH" },
  );
}

export type Shipment = {
  id: number;
  orderId: number;
  customerId: number;
  customerName: string;
  pickupAddress: string;
  deliveryAddress: string;
  weightKg: number;
  expectedDeliveryAt: string | null;
  status: string;
  currentLocation: string;
  lastUpdatedAt: string;
  assignmentId: number | null;
  driverId: number | null;
  driverName: string | null;
  vehicleId: number | null;
  vehicleType: string | null;
  licensePlate: string | null;
};

export type Assignment = {
  id: number;
  shipmentId: number;
  orderId: number;
  branchId: number;
  customerName: string;
  pickupAddress: string;
  deliveryAddress: string;
  weightKg: number;
  expectedDeliveryAt: string | null;
  driverId: number;
  driverName: string;
  licenseNumber: string;
  vehicleId: number;
  vehicleType: string;
  licensePlate: string;
  vehicleCapacityKg: number;
  reviewedByStaffId: number | null;
  reviewedByStaffName: string | null;
  status: string;
};

export type Driver = {
  id: number;
  name: string;
  branchId: number;
  licenseNumber: string;
  licenseExpiry: string;
  status: string;
};

export type Vehicle = {
  id: number;
  branchId: number;
  type: string;
  capacityKg: number;
  licensePlate: string;
  status: string;
};

export function getStaffShipments(
  token: string,
  status = "PENDING_ASSIGNMENT",
  signal?: AbortSignal,
) {
  return authorizedRequest<Shipment[]>(
    `/api/shipments?status=${status}`,
    token,
    { signal },
  );
}

export function createAssignment(shipmentId: number, token: string) {
  return authorizedRequest<Assignment>(
    `/api/assignments/shipments/${shipmentId}`,
    token,
    { method: "POST" },
  );
}

export function getAssignments(
  token: string,
  status: string,
  signal?: AbortSignal,
) {
  const query = status === "ALL" ? "" : `?status=${status}`;
  return authorizedRequest<Assignment[]>(`/api/assignments${query}`, token, {
    signal,
  });
}

export function getAvailableDrivers(
  branchId: number,
  token: string,
) {
  return authorizedRequest<Driver[]>(
    `/api/drivers/available?branchId=${branchId}`,
    token,
  );
}

export function getAvailableVehicles(
  branchId: number,
  minCapacityKg: number,
  token: string,
) {
  const query = new URLSearchParams({
    branchId: String(branchId),
    minCapacityKg: String(minCapacityKg),
  });
  return authorizedRequest<Vehicle[]>(`/api/vehicles/available?${query}`, token);
}

export function updateAssignmentResources(
  assignmentId: number,
  driverId: number,
  vehicleId: number,
  token: string,
) {
  const query = new URLSearchParams({
    driverId: String(driverId),
    vehicleId: String(vehicleId),
  });
  return authorizedRequest<Assignment>(
    `/api/assignments/${assignmentId}/resources?${query}`,
    token,
    { method: "PATCH" },
  );
}

export function updateAssignmentStatus(
  assignmentId: number,
  status: "APPROVED" | "CANCELLED",
  token: string,
) {
  return authorizedRequest<Assignment>(
    `/api/assignments/${assignmentId}/status?status=${status}`,
    token,
    { method: "PATCH" },
  );
}

export function getMyShipments(
  token: string,
  status: "ACTIVE" | "COMPLETED",
  signal?: AbortSignal,
) {
  return authorizedRequest<Shipment[]>(
    `/api/shipments/my?status=${status}`,
    token,
    { signal },
  );
}

export function updateShipmentTracking(
  shipmentId: number,
  status: "PICKED_UP" | "IN_TRANSIT" | "DELIVERED",
  currentLocation: string,
  token: string,
) {
  const query = new URLSearchParams({ status, currentLocation });
  return authorizedRequest<Shipment>(
    `/api/shipments/${shipmentId}/tracking?${query}`,
    token,
    { method: "PATCH" },
  );
}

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

export function getMyInvoices(token: string, signal?: AbortSignal) {
  return authorizedRequest<Invoice[]>("/api/invoices/my", token, { signal });
}

export function payInvoice(
  invoiceId: number,
  paymentMethod: "CASH" | "CARD",
  token: string,
) {
  return authorizedRequest<Invoice>(
    `/api/invoices/${invoiceId}/payment?paymentMethod=${paymentMethod}`,
    token,
    { method: "POST" },
  );
}
