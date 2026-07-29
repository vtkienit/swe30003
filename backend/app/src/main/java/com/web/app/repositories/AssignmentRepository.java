package com.web.app.repositories;

import com.web.app.entities.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    boolean existsByShipment_IdAndStatusIn(Long shipmentId, List<String> statuses);

    List<Assignment> findByShipment_Order_Offering_Branch_IdAndStatusOrderByIdDesc(
            Long branchId,
            String status
    );

    List<Assignment> findByShipment_Order_Offering_Branch_IdOrderByIdDesc(Long branchId);

    List<Assignment> findByDriver_UserIdAndStatusAndShipment_StatusInOrderByIdDesc(
            Long driverId,
            String assignmentStatus,
            List<String> shipmentStatuses
    );

    List<Assignment> findByDriver_UserIdAndStatusAndShipment_StatusOrderByIdDesc(
            Long driverId,
            String assignmentStatus,
            String shipmentStatus
    );

    Optional<Assignment> findByShipment_IdAndDriver_UserIdAndStatus(
            Long shipmentId,
            Long driverId,
            String status
    );

    boolean existsByShipment_IdAndDriver_UserIdAndStatusIn(
            Long shipmentId,
            Long driverId,
            List<String> statuses
    );

    Optional<Assignment> findFirstByShipment_IdAndStatusInOrderByIdDesc(
            Long shipmentId,
            List<String> statuses
    );
}
