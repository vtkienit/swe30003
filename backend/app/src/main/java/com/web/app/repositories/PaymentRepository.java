package com.web.app.repositories;

import com.web.app.entities.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

// Access payment records
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // Find the payment stored for an invoice
    Optional<Payment> findByInvoice_Id(Long invoiceId);
}
