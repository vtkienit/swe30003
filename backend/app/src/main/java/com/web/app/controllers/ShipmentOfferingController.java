package com.web.app.controllers;

import com.web.app.dtos.ShipmentOfferingResponse;
import com.web.app.services.ShipmentOfferingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

// Handle public shipment offering requests
@RestController
@RequestMapping("/api/offerings")
public class ShipmentOfferingController {

    private final ShipmentOfferingService shipmentOfferingService;

    // Inject shipment offering operations
    public ShipmentOfferingController(ShipmentOfferingService shipmentOfferingService) {
        this.shipmentOfferingService = shipmentOfferingService;
    }

    // Load all public shipment offerings
    @GetMapping
    public List<ShipmentOfferingResponse> getAllOfferings() {
        return shipmentOfferingService.getAllOfferings();
    }

    // Load one public shipment offering
    @GetMapping("/{offeringId}")
    public ShipmentOfferingResponse getOfferingById(@PathVariable Long offeringId) {
        return shipmentOfferingService.getOfferingById(offeringId);
    }
}
