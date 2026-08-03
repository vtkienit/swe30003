package com.web.app.repositories;

import com.web.app.entities.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

// Access shipment records and tracking lists
public interface ShipmentRepository extends JpaRepository<Shipment, Long> {

    // Check whether an order already has a shipment
    boolean existsByOrder_Id(Long orderId);

    // Find the shipment created for an order
    Optional<Shipment> findByOrder_Id(Long orderId);

    // Load all shipments from a branch
    List<Shipment> findByOrder_Offering_Branch_IdOrderByIdDesc(Long branchId);

    // Load shipments with one status from a branch
    List<Shipment> findByOrder_Offering_Branch_IdAndStatusOrderByIdDesc(
            Long branchId,
            String status
    );

    // Load customer shipments with selected statuses
    List<Shipment> findByOrder_Customer_IdAndStatusInOrderByIdDesc(
            Long customerId,
            List<String> statuses
    );

    // Load customer shipments with one status
    List<Shipment> findByOrder_Customer_IdAndStatusOrderByIdDesc(
            Long customerId,
            String status
    );
}
