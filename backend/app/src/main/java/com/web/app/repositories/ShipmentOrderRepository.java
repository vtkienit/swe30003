package com.web.app.repositories;

import com.web.app.entities.ShipmentOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

// Access shipment order records
public interface ShipmentOrderRepository extends JpaRepository<ShipmentOrder, Long> {

    // Load orders owned by a customer
    List<ShipmentOrder> findByCustomer_IdOrderByOrderDateDesc(Long customerId);

    // Load orders with one status from a branch
    List<ShipmentOrder> findByOffering_Branch_IdAndStatusOrderByOrderDateDesc(
            Long branchId,
            String status
    );

    // Load all orders from a branch
    List<ShipmentOrder> findByOffering_Branch_IdOrderByOrderDateDesc(Long branchId);
}
