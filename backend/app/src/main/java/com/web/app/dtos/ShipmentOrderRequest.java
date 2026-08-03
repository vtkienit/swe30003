package com.web.app.dtos;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

// Receive and validate shipment order form data
@Getter
@Setter
@NoArgsConstructor
public class ShipmentOrderRequest {

    private Long offeringId;

    @NotBlank(message = "Pickup address is required")
    @Size(max = 200, message = "Pickup address must not exceed 200 characters")
    private String pickupAddress;

    @NotNull(message = "Requested pickup time is required")
    @Future(message = "Requested pickup time must be in the future")
    private LocalDateTime requestedPickupAt;

    @NotBlank(message = "Delivery address is required")
    @Size(max = 200, message = "Delivery address must not exceed 200 characters")
    private String deliveryAddress;

    @Positive(message = "Weight must be greater than 0")
    private double weightKg;
}
