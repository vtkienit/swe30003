package com.web.app.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.web.app.dtos.UserLoginRequest;
import com.web.app.dtos.UserLoginResponse;
import com.web.app.dtos.UserRegisterRequest;
import com.web.app.dtos.UserResponse;
import com.web.app.services.UserService;

// Handle user registration and login requests
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    // Inject user account operations
    public UserController(UserService userService) {
        this.userService = userService;
    }

    // Register one customer account
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createUser(@Valid @RequestBody UserRegisterRequest request) {
        return userService.createUser(request);
    }

    // Authenticate one user account
    @PostMapping("/login")
    public UserLoginResponse login(@Valid @RequestBody UserLoginRequest request) {
        return userService.login(request);
    }
}
