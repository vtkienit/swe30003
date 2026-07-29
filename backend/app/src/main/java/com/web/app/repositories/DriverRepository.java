package com.web.app.repositories;

import com.web.app.entities.Driver;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DriverRepository extends JpaRepository<Driver, Long> {

    Optional<Driver> findByLicenseNumber(String licenseNumber);

    Optional<Driver> findFirstByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
            Long branchId,
            String status,
            LocalDate currentDate
    );

    List<Driver> findByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
            Long branchId,
            String status,
            LocalDate currentDate
    );
}
