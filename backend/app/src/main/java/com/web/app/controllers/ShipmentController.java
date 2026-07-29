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

@RestController
@RequestMapping("/api/shipments")
public class ShipmentController {

    private final ShipmentService shipmentService;

    public ShipmentController(ShipmentService shipmentService) {
        this.shipmentService = shipmentService;
    }

    @GetMapping
    public List<ShipmentResponse> getShipments(
            @RequestParam(required = false) String status,
            Authentication authentication
    ) {
        return shipmentService.getShipments(status, currentUserId(authentication));
    }

    @GetMapping("/my")
    public List<ShipmentResponse> getMyShipments(
            @RequestParam(required = false) String status,
            Authentication authentication
    ) {
        return shipmentService.getMyShipments(status, currentUserId(authentication));
    }

    @GetMapping("/{shipmentId}")
    public ShipmentResponse getShipmentById(
            @PathVariable Long shipmentId,
            Authentication authentication
    ) {
        return shipmentService.getShipmentById(
                shipmentId,
                currentUserId(authentication)
        );
    }

    @GetMapping("/order/{orderId}")
    public ShipmentResponse getShipmentByOrderId(
            @PathVariable Long orderId,
            Authentication authentication
    ) {
        return shipmentService.getShipmentByOrderId(
                orderId,
                currentUserId(authentication)
        );
    }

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

    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
