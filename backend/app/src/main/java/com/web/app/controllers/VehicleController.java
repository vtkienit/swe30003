package com.web.app.controllers;

import com.web.app.dtos.VehicleResponse;
import com.web.app.services.AssignmentService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

// Handle vehicle lookup requests
@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final AssignmentService assignmentService;

    // Inject vehicle availability operations
    public VehicleController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    // Load available vehicles with enough capacity
    @GetMapping("/available")
    public List<VehicleResponse> getAvailableVehicles(@RequestParam Long branchId, @RequestParam double minCapacityKg, Authentication authentication) {
        return assignmentService.getAvailableVehicles(branchId, minCapacityKg, currentUserId(authentication));
    }

    // Read the user id stored by JWT authentication
    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
