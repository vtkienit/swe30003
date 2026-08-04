package com.web.app.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

// Store a customer request and its prepared price
@Entity
@Table(name = "shipment_orders")
@Getter
@Setter
@NoArgsConstructor
public class ShipmentOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne
    @JoinColumn(name = "offering_id", nullable = false)
    private ShipmentOffering offering;

    @Column(nullable = false, length = 500)
    private String pickupAddress;

    @Column(nullable = false)
    private LocalDateTime requestedPickupAt;

    @Column(nullable = false, length = 500)
    private String deliveryAddress;

    private LocalDateTime expectedDeliveryAt;

    @Column(nullable = false)
    private double weightKg;

    private Double distanceKm;

    private Double estimatedAmount;

    @Column(nullable = false)
    private String status = "PENDING_PRICE";

    @Column(length = 300)
    private String rejectionReason;

    @Column(nullable = false)
    private LocalDateTime orderDate;

    @ManyToOne
    @JoinColumn(name = "processed_by_staff_id")
    private Staff processedByStaff;
}
