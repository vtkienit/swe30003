package com.web.app.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import com.web.app.entities.User;
import java.util.List;
import java.util.Optional;

// Access user account records
public interface UserRepository extends JpaRepository<User, Long> {

    // Check whether an email is already registered
    boolean existsByEmail(String email);

    // Find a user account by email
    Optional<User> findByEmail(String email);

    // Load all users except one account
    List<User> findByIdNot(Long id);
}
