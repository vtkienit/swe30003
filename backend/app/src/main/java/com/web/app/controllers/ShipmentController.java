package com.web.app.controllers;

import com.web.app.dtos.ShipmentResponse;
import com.web.app.services.ShipmentService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

// Handle shipment tracking requests
@RestController
@RequestMapping("/api/shipments")
public class ShipmentController {

    private final ShipmentService shipmentService;

    // Inject shipment business operations
    public ShipmentController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    // Load shipments from the current staff branch
    @GetMapping
    public List<ShipmentResponse> getShipments(@RequestParam(required = false) String status, Authentication authentication) {
        return shipmentService.getShipments(status, currentUserId(authentication));
    }

    // Load shipments visible to the current user
    @GetMapping("/my")
    public List<ShipmentResponse> getMyShipments(@RequestParam(required = false) String status, Authentication authentication) {
        return shipmentService.getMyShipments(status, currentUserId(authentication));
    }

    // Load one visible shipment by id
    @GetMapping("/{shipmentId}")
    public ShipmentResponse getShipmentById(@PathVariable Long shipmentId, Authentication authentication) {
        return shipmentService.getShipmentById(shipmentId, currentUserId(authentication));
    }

    // Load the shipment created for an order
    @GetMapping("/order/{orderId}")
    public ShipmentResponse getShipmentByOrderId(@PathVariable Long orderId, Authentication authentication) {
        return shipmentService.getShipmentByOrderId(orderId, currentUserId(authentication));
    }

    // Update shipment status and current location
    @PatchMapping("/{shipmentId}/tracking")
    public ShipmentResponse updateTracking(
            @PathVariable Long shipmentId,
            @RequestParam String status,
            @RequestParam String currentLocation,
            Authentication authentication
    ) {
        return shipmentService.updateTracking(
                shipmentId,
                status,
                currentLocation,
                currentUserId(authentication)
        );
    }

    // Read the user id stored by JWT authentication
    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
