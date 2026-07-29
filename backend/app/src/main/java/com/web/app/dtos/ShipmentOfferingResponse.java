package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class ShipmentOfferingResponse {

    private Long id;
    private Long branchId;
    private String branchName;
    private String name;
    private String description;
    private String originCity;
    private String destinationCity;
    private double pricePerKm;
    private double maxWeightKg;
}
