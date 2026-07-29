package com.web.app.repositories;

import com.web.app.entities.ShipmentOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShipmentOrderRepository extends JpaRepository<ShipmentOrder, Long> {

    List<ShipmentOrder> findByCustomer_IdOrderByOrderDateDesc(Long customerId);

    List<ShipmentOrder> findByOffering_Branch_IdAndStatusOrderByOrderDateDesc(
            Long branchId,
            String status
    );

    List<ShipmentOrder> findByOffering_Branch_IdOrderByOrderDateDesc(Long branchId);
}
