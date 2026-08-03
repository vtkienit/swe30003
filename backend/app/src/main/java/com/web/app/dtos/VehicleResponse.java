package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;

// Return vehicle capacity and availability details
@Getter
@AllArgsConstructor
public class VehicleResponse {

    private Long id;
    private Long branchId;
    private String type;
    private double capacityKg;
    private String licensePlate;
    private String status;
}
