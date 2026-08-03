package com.web.app.repositories;

import com.web.app.entities.Branch;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

// Access branch records
public interface BranchRepository extends JpaRepository<Branch, Long> {

    // Find a branch by its unique name
    Optional<Branch> findByName(String name);
}
