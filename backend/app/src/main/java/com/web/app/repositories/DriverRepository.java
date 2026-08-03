package com.web.app.repositories;

import com.web.app.entities.Driver;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

// Access driver records and availability queries
public interface DriverRepository extends JpaRepository<Driver, Long> {

    // Find a driver by the unique licence number
    Optional<Driver> findByLicenseNumber(String licenseNumber);

    // Find the first available driver with a valid licence
    Optional<Driver> findFirstByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
            Long branchId,
            String status,
            LocalDate currentDate
    );

    // Load available drivers with valid licences from a branch
    List<Driver> findByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
            Long branchId,
            String status,
            LocalDate currentDate
    );
}
