package com.web.app.repositories;

import com.web.app.entities.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

// Access assignment records and assignment workflow queries
public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    // Check whether a shipment already has an active assignment
    boolean existsByShipment_IdAndStatusIn(Long shipmentId, List<String> statuses);

    // Load assignments with one status from a branch
    List<Assignment> findByShipment_Order_Offering_Branch_IdAndStatusOrderByIdDesc(
            Long branchId,
            String status
    );

    // Load all assignments from a branch
    List<Assignment> findByShipment_Order_Offering_Branch_IdOrderByIdDesc(Long branchId);

    // Load a driver's assignments with selected shipment statuses
    List<Assignment> findByDriver_UserIdAndStatusAndShipment_StatusInOrderByIdDesc(
            Long driverId,
            String assignmentStatus,
            List<String> shipmentStatuses
    );

    // Load a driver's assignments with one shipment status
    List<Assignment> findByDriver_UserIdAndStatusAndShipment_StatusOrderByIdDesc(
            Long driverId,
            String assignmentStatus,
            String shipmentStatus
    );

    // Find one assignment owned by a driver with the given status
    Optional<Assignment> findByShipment_IdAndDriver_UserIdAndStatus(
            Long shipmentId,
            Long driverId,
            String status
    );

    // Check whether a driver is assigned to a shipment
    boolean existsByShipment_IdAndDriver_UserIdAndStatusIn(
            Long shipmentId,
            Long driverId,
            List<String> statuses
    );

    // Find the newest active assignment of a shipment
    Optional<Assignment> findFirstByShipment_IdAndStatusInOrderByIdDesc(
            Long shipmentId,
            List<String> statuses
    );
}
