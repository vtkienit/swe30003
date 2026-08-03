import { authorizedRequest } from "./apiClient";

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

// Load shipments from the staff branch
export function getStaffShipments(token: string, status = "PENDING_ASSIGNMENT", signal?: AbortSignal) {
  return authorizedRequest<Shipment[]>(
    `/api/shipments?status=${status}`,
    token,
    { signal },
  );
}

// Load active or completed shipments for one user
export function getMyShipments(token: string, status: "ACTIVE" | "COMPLETED", signal?: AbortSignal) {
  return authorizedRequest<Shipment[]>(
    `/api/shipments/my?status=${status}`,
    token,
    { signal },
  );
}

// Move a shipment to its next tracking status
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
