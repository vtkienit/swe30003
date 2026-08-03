import { authorizedRequest } from "./apiClient";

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

// Create a driver and vehicle proposal
export function createAssignment(shipmentId: number, token: string) {
  return authorizedRequest<Assignment>(
    `/api/assignments/shipments/${shipmentId}`,
    token,
    { method: "POST" },
  );
}

// Load assignments by status
export function getAssignments(token: string, status: string, signal?: AbortSignal) {
  const query = status === "ALL" ? "" : `?status=${status}`;
  return authorizedRequest<Assignment[]>(`/api/assignments${query}`, token, {
    signal,
  });
}

// Load available drivers from one branch
export function getAvailableDrivers(branchId: number, token: string) {
  return authorizedRequest<Driver[]>(
    `/api/drivers/available?branchId=${branchId}`,
    token,
  );
}

// Load vehicles that meet the minimum capacity
export function getAvailableVehicles(branchId: number, minCapacityKg: number, token: string) {
  const query = new URLSearchParams({
    branchId: String(branchId),
    minCapacityKg: String(minCapacityKg),
  });
  return authorizedRequest<Vehicle[]>(`/api/vehicles/available?${query}`, token);
}

// Replace the proposed driver and vehicle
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

// Approve or cancel one assignment
export function updateAssignmentStatus(assignmentId: number, status: "APPROVED" | "CANCELLED", token: string) {
  return authorizedRequest<Assignment>(
    `/api/assignments/${assignmentId}/status?status=${status}`,
    token,
    { method: "PATCH" },
  );
}
