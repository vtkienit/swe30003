package com.web.app.repositories;

import com.web.app.entities.Staff;
import org.springframework.data.jpa.repository.JpaRepository;

// Access staff profile records
public interface StaffRepository extends JpaRepository<Staff, Long> {
}
