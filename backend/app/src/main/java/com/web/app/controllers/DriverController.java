package com.web.app.controllers;

import com.web.app.dtos.DriverResponse;
import com.web.app.services.AssignmentService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {

    private final AssignmentService assignmentService;

    public DriverController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @GetMapping("/available")
    public List<DriverResponse> getAvailableDrivers(
            @RequestParam Long branchId,
            Authentication authentication
    ) {
        return assignmentService.getAvailableDrivers(
                branchId,
                currentUserId(authentication)
        );
    }

    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
