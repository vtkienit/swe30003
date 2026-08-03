package com.web.app.repositories;

import com.web.app.entities.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

// Access invoice records
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    // Check whether an order already has an invoice
    boolean existsByOrder_Id(Long orderId);

    // Find the invoice created for an order
    Optional<Invoice> findByOrder_Id(Long orderId);

    // Load all invoices owned by a customer
    List<Invoice> findByOrder_Customer_IdOrderByIssuedAtDesc(Long customerId);
}
