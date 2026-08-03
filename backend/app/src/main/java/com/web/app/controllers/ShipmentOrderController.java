package com.web.app.controllers;

import com.web.app.dtos.ShipmentOrderRequest;
import com.web.app.dtos.ShipmentOrderResponse;
import com.web.app.services.ShipmentOrderService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDateTime;
import java.util.List;

// Handle shipment order requests
@RestController
@RequestMapping("/api/orders")
public class ShipmentOrderController {

    private final ShipmentOrderService shipmentOrderService;

    // Inject shipment order business operations
    public ShipmentOrderController(ShipmentOrderService shipmentOrderService) {
        this.shipmentOrderService = shipmentOrderService;
    }

    // Create a shipment order for the current customer
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ShipmentOrderResponse createOrder(@Valid @RequestBody ShipmentOrderRequest request, Authentication authentication) {
        return shipmentOrderService.createOrder(request, currentUserId(authentication));
    }

    // Load orders owned by the current customer
    @GetMapping("/my")
    public List<ShipmentOrderResponse> getMyOrders(Authentication authentication) {
        return shipmentOrderService.getMyOrders(currentUserId(authentication));
    }

    // Load orders from the current staff branch
    @GetMapping
    public List<ShipmentOrderResponse> getOrders(@RequestParam(required = false) String status, Authentication authentication) {
        return shipmentOrderService.getOrders(status, currentUserId(authentication));
    }

    // Load one order visible to the current user
    @GetMapping("/{orderId}")
    public ShipmentOrderResponse getOrderById(@PathVariable Long orderId, Authentication authentication) {
        return shipmentOrderService.getOrderById(orderId, currentUserId(authentication));
    }

    // Update an order before staff pricing
    @PatchMapping("/{orderId}")
    public ShipmentOrderResponse updateOrder(@PathVariable Long orderId, @Valid @RequestBody ShipmentOrderRequest request, Authentication authentication) {
        return shipmentOrderService.updateOrder(orderId, request, currentUserId(authentication));
    }

    // Save the price and expected delivery time
    @PatchMapping("/{orderId}/pricing")
    public ShipmentOrderResponse priceOrder(
            @PathVariable Long orderId,
            @RequestParam double distanceKm,
            @RequestParam double estimatedAmount,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime expectedDeliveryAt,
            Authentication authentication
    ) {
        return shipmentOrderService.priceOrder(
                orderId,
                distanceKm,
                estimatedAmount,
                expectedDeliveryAt,
                currentUserId(authentication)
        );
    }

    // Confirm, cancel or reject one order
    @PatchMapping("/{orderId}/status")
    public ShipmentOrderResponse updateStatus(
            @PathVariable Long orderId,
            @RequestParam String status,
            @RequestParam(required = false) String rejectionReason,
            Authentication authentication
    ) {
        return shipmentOrderService.updateStatus(
                orderId,
                status,
                rejectionReason,
                currentUserId(authentication)
        );
    }

    // Read the user id stored by JWT authentication
    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
