package com.web.app.repositories;

import com.web.app.entities.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    Optional<Vehicle> findByLicensePlate(String licensePlate);

    Optional<Vehicle> findFirstByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
            Long branchId,
            String status,
            double minimumCapacityKg
    );

    List<Vehicle> findByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
            Long branchId,
            String status,
            double minimumCapacityKg
    );
}
