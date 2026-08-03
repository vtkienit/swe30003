package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.time.LocalDateTime;

// Return complete shipment order details to customers and staff
@Getter
@AllArgsConstructor
public class ShipmentOrderResponse {

    private Long id;
    private Long customerId;
    private String customerName;
    private Long offeringId;
    private String offeringName;
    private String offeringOriginCity;
    private String offeringDestinationCity;
    private double offeringPricePerKm;
    private double offeringMaxWeightKg;
    private Long branchId;
    private String branchName;
    private String pickupAddress;
    private LocalDateTime requestedPickupAt;
    private String deliveryAddress;
    private LocalDateTime expectedDeliveryAt;
    private double weightKg;
    private Double distanceKm;
    private Double estimatedAmount;
    private String status;
    private String rejectionReason;
    private LocalDateTime orderDate;
    private Long processedByStaffId;
    private String processedByStaffName;
}
