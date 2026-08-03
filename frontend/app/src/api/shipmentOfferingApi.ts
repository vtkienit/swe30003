import { apiRequest } from "./apiClient";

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

// Load public shipment offerings
export function getShipmentOfferings(signal?: AbortSignal) {
  return apiRequest<ShipmentOffering[]>("/api/offerings", { signal });
}
