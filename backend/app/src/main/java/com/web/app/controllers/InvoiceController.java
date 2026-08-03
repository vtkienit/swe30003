package com.web.app.controllers;

import com.web.app.dtos.InvoiceResponse;
import com.web.app.services.InvoiceService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

// Handle invoice and payment requests
@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;

    // Inject invoice business operations
    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    // Load invoices owned by the current customer
    @GetMapping("/my")
    public List<InvoiceResponse> getMyInvoices(Authentication authentication) {
        return invoiceService.getMyInvoices(currentUserId(authentication));
    }

    // Load one visible invoice by id
    @GetMapping("/{invoiceId}")
    public InvoiceResponse getInvoiceById(@PathVariable Long invoiceId, Authentication authentication) {
        return invoiceService.getInvoiceById(invoiceId, currentUserId(authentication));
    }

    // Load the invoice created for an order
    @GetMapping("/order/{orderId}")
    public InvoiceResponse getInvoiceByOrderId(@PathVariable Long orderId, Authentication authentication) {
        return invoiceService.getInvoiceByOrderId(orderId, currentUserId(authentication));
    }

    // Store a simulated payment attempt
    @PostMapping("/{invoiceId}/payment")
    @ResponseStatus(HttpStatus.CREATED)
    public InvoiceResponse processPayment(
            @PathVariable Long invoiceId,
            @RequestParam String paymentMethod,
            @RequestParam(defaultValue = "true") boolean successful,
            Authentication authentication
    ) {
        return invoiceService.processPayment(
                invoiceId,
                paymentMethod,
                successful,
                currentUserId(authentication)
        );
    }

    // Read the user id stored by JWT authentication
    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
