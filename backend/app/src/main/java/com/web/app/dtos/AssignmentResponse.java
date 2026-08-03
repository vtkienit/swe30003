package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.time.LocalDateTime;

// Return assignment, driver and vehicle details to staff
@Getter
@AllArgsConstructor
public class AssignmentResponse {

    private Long id;
    private Long shipmentId;
    private Long orderId;
    private Long branchId;
    private String customerName;
    private String pickupAddress;
    private String deliveryAddress;
    private double weightKg;
    private LocalDateTime expectedDeliveryAt;
    private Long driverId;
    private String driverName;
    private String licenseNumber;
    private Long vehicleId;
    private String vehicleType;
    private String licensePlate;
    private double vehicleCapacityKg;
    private Long reviewedByStaffId;
    private String reviewedByStaffName;
    private String status;
}
