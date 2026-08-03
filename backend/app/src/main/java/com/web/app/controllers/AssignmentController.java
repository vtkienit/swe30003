package com.web.app.controllers;

import com.web.app.dtos.AssignmentResponse;
import com.web.app.services.AssignmentService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

// Handle assignment requests from staff
@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {

    private final AssignmentService assignmentService;

    // Inject assignment business operations
    public AssignmentController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    // Create a resource proposal for one shipment
    @PostMapping("/shipments/{shipmentId}")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentResponse createAssignment(@PathVariable Long shipmentId, Authentication authentication) {
        return assignmentService.createAssignment(shipmentId, currentUserId(authentication));
    }

    // Load assignments visible to the current staff member
    @GetMapping
    public List<AssignmentResponse> getAssignments(@RequestParam(required = false) String status, Authentication authentication) {
        return assignmentService.getAssignments(status, currentUserId(authentication));
    }

    // Load one assignment by id
    @GetMapping("/{assignmentId}")
    public AssignmentResponse getAssignmentById(@PathVariable Long assignmentId, Authentication authentication) {
        return assignmentService.getAssignmentById(assignmentId, currentUserId(authentication));
    }

    // Replace the proposed driver or vehicle
    @PatchMapping("/{assignmentId}/resources")
    public AssignmentResponse updateResources(
            @PathVariable Long assignmentId,
            @RequestParam(required = false) Long driverId,
            @RequestParam(required = false) Long vehicleId,
            Authentication authentication
    ) {
        return assignmentService.updateResources(
                assignmentId,
                driverId,
                vehicleId,
                currentUserId(authentication)
        );
    }

    // Approve or cancel one assignment
    @PatchMapping("/{assignmentId}/status")
    public AssignmentResponse updateStatus(@PathVariable Long assignmentId, @RequestParam String status, Authentication authentication) {
        return assignmentService.updateStatus(assignmentId, status, currentUserId(authentication));
    }

    // Read the user id stored by JWT authentication
    private Long currentUserId(Authentication authentication) {
        return (Long) authentication.getPrincipal();
    }
}
