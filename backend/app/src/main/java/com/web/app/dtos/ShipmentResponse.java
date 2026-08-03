package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.time.LocalDateTime;

// Return shipment tracking and assignment details
@Getter
@AllArgsConstructor
public class ShipmentResponse {

    private Long id;
    private Long orderId;
    private Long customerId;
    private String customerName;
    private String pickupAddress;
    private String deliveryAddress;
    private double weightKg;
    private LocalDateTime expectedDeliveryAt;
    private String status;
    private String currentLocation;
    private LocalDateTime lastUpdatedAt;
    private Long assignmentId;
    private Long driverId;
    private String driverName;
    private Long vehicleId;
    private String vehicleType;
    private String licensePlate;
}
