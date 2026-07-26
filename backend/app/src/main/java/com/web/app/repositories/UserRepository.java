package com.web.app.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.web.app.entities.User;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    Optional<User> findByEmail(String email);

    List<User> findByIdNot(Long id);
}