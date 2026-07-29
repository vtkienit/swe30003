package com.web.app.repositories;

import com.web.app.entities.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    boolean existsByOrder_Id(Long orderId);

    Optional<Invoice> findByOrder_Id(Long orderId);

    List<Invoice> findByOrder_Customer_IdOrderByIssuedAtDesc(Long customerId);
}
