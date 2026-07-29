package com.web.app.repositories;

import com.web.app.entities.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShipmentRepository extends JpaRepository<Shipment, Long> {

    boolean existsByOrder_Id(Long orderId);

    Optional<Shipment> findByOrder_Id(Long orderId);

    List<Shipment> findByOrder_Offering_Branch_IdOrderByIdDesc(Long branchId);

    List<Shipment> findByOrder_Offering_Branch_IdAndStatusOrderByIdDesc(
            Long branchId,
            String status
    );

    List<Shipment> findByOrder_Customer_IdAndStatusInOrderByIdDesc(
            Long customerId,
            List<String> statuses
    );

    List<Shipment> findByOrder_Customer_IdAndStatusOrderByIdDesc(
            Long customerId,
            String status
    );
}
