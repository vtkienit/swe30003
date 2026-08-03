package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.time.LocalDateTime;

// Return invoice and payment details to a customer
@Getter
@AllArgsConstructor
public class InvoiceResponse {

    private Long id;
    private Long orderId;
    private Long customerId;
    private String customerName;
    private double totalAmount;
    private String status;
    private LocalDateTime issuedAt;
    private Long paymentId;
    private Double paymentAmount;
    private String paymentMethod;
    private String paymentStatus;
    private LocalDateTime paymentDate;
}
