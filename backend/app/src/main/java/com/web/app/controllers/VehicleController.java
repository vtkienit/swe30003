package com.web.app.controllers;

import com.web.app.dtos.VehicleResponse;
import com.web.app.services.AssignmentService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final AssignmentService assignmentService;

    public VehicleController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @GetMapping("/available")
    public List<VehicleResponse> getAvailableVehicles(
            @RequestParam Long branchId,
            @RequestParam double minCapacityKg,
            Authentication authentication
    ) {
        return assignmentService.getAvailableVehicles(
                branchId,
                minCapacityKg,
                currentUserId(authentication)
        );
    }

    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
