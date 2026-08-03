package com.web.app.repositories;

import com.web.app.entities.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

// Access vehicle records and availability queries
public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    // Find a vehicle by its unique licence plate
    Optional<Vehicle> findByLicensePlate(String licensePlate);

    // Find the first available vehicle with enough capacity
    Optional<Vehicle> findFirstByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
            Long branchId,
            String status,
            double minimumCapacityKg
    );

    // Load available vehicles with enough capacity from a branch
    List<Vehicle> findByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
            Long branchId,
            String status,
            double minimumCapacityKg
    );
}
