package com.web.app.services;

import com.web.app.dtos.ShipmentResponse;
import com.web.app.entities.Assignment;
import com.web.app.entities.Driver;
import com.web.app.entities.Shipment;
import com.web.app.entities.ShipmentOrder;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.AssignmentRepository;
import com.web.app.repositories.DriverRepository;
import com.web.app.repositories.ShipmentRepository;
import com.web.app.repositories.StaffRepository;
import com.web.app.repositories.UserRepository;
import com.web.app.repositories.VehicleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

// Manage shipment visibility and tracking
@Service
public class ShipmentService {

    private static final String CONFIRMED = "CONFIRMED";
    private static final String ACTIVE = "ACTIVE";
    private static final String PENDING_ASSIGNMENT = "PENDING_ASSIGNMENT";
    private static final String APPROVED = "APPROVED";
    private static final String COMPLETED = "COMPLETED";
    private static final String AVAILABLE = "AVAILABLE";

    private static final String ASSIGNED = "ASSIGNED";
    private static final String PICKED_UP = "PICKED_UP";
    private static final String IN_TRANSIT = "IN_TRANSIT";
    private static final String DELIVERED = "DELIVERED";
    private static final List<String> SHIPMENT_STATUSES = List.of(
            PENDING_ASSIGNMENT,
            ASSIGNED,
            PICKED_UP,
            IN_TRANSIT,
            DELIVERED
    );

    private final ShipmentRepository shipmentRepository;
    private final AssignmentRepository assignmentRepository;
    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final DriverRepository driverRepository;
    private final VehicleRepository vehicleRepository;

    // Inject repositories used by shipment tracking
    public ShipmentService(
            ShipmentRepository shipmentRepository,
            AssignmentRepository assignmentRepository,
            UserRepository userRepository,
            StaffRepository staffRepository,
            DriverRepository driverRepository,
            VehicleRepository vehicleRepository
    ) {
        this.shipmentRepository = shipmentRepository;
        this.assignmentRepository = assignmentRepository;
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.driverRepository = driverRepository;
        this.vehicleRepository = vehicleRepository;
    }

    // Create a shipment for a confirmed order
    public Shipment createShipment(ShipmentOrder order) {
        if (!CONFIRMED.equals(order.getStatus())) {
            throw new BaseException(
                    "Shipment can only be created from a confirmed order",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (shipmentRepository.existsByOrder_Id(order.getId())) {
            throw new BaseException(
                    "Shipment already exists for this order",
                    HttpStatus.CONFLICT
            );
        }

        Shipment shipment = new Shipment();
        shipment.setOrder(order);
        shipment.setStatus(PENDING_ASSIGNMENT);
        shipment.setCurrentLocation(order.getPickupAddress());
        shipment.setLastUpdatedAt(LocalDateTime.now());

        return shipmentRepository.save(shipment);
    }

    // Load shipments from the staff branch
    public List<ShipmentResponse> getShipments(String status, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        Long branchId = staff.getBranch().getId();

        List<Shipment> shipments;

        if (status == null || status.isBlank()) {
            shipments = shipmentRepository
                    .findByOrder_Offering_Branch_IdOrderByIdDesc(branchId);
        } else {
            String normalizedStatus = normalizeStatus(status);

            if (!SHIPMENT_STATUSES.contains(normalizedStatus)) {
                throw new BaseException("Invalid shipment status", HttpStatus.BAD_REQUEST);
            }

            shipments = shipmentRepository
                    .findByOrder_Offering_Branch_IdAndStatusOrderByIdDesc(
                            branchId,
                            normalizedStatus
                    );
        }

        // Add current assignment details to each shipment response
        return shipments.stream()
                .map(shipment -> toResponse(shipment, findActiveAssignment(shipment.getId())))
                .toList();
    }

    // Load active or completed shipments for one user
    public List<ShipmentResponse> getMyShipments(String status, Long currentUserId) {
        User user = getUser(currentUserId);
        String filter = status == null || status.isBlank()
                ? ACTIVE
                : status.trim().toUpperCase();

        if (!List.of(ACTIVE, COMPLETED).contains(filter)) {
            throw new BaseException(
                    "Status must be ACTIVE or COMPLETED",
                    HttpStatus.BAD_REQUEST
            );
        }

        String role = user.getRole() == null ? "" : user.getRole().toUpperCase();

        // Use separate queries because drivers and customers own different data
        return switch (role) {
            case "DRIVER" -> getDriverShipments(filter, user);
            case "CUSTOMER", "USER" -> getCustomerShipments(filter, user.getId());
            default -> throw new BaseException(
                    "You cannot view these shipments",
                    HttpStatus.FORBIDDEN
            );
        };
    }

    // Load active or completed shipments assigned to a driver
    private List<ShipmentResponse> getDriverShipments(String filter, User user) {
        getDriver(user);

        List<Assignment> assignments = switch (filter) {
            case ACTIVE -> assignmentRepository
                    .findByDriver_UserIdAndStatusAndShipment_StatusInOrderByIdDesc(
                            user.getId(),
                            APPROVED,
                            List.of(ASSIGNED, PICKED_UP, IN_TRANSIT)
                    );
            case COMPLETED -> assignmentRepository
                    .findByDriver_UserIdAndStatusAndShipment_StatusOrderByIdDesc(
                            user.getId(),
                            COMPLETED,
                            DELIVERED
                    );
            default -> List.of();
        };

        // Convert each driver assignment into shipment tracking data
        return assignments
                .stream()
                .map(assignment -> toResponse(assignment.getShipment(), assignment))
                .toList();
    }

    // Load active or completed shipments owned by a customer
    private List<ShipmentResponse> getCustomerShipments(String filter, Long customerId) {
        List<Shipment> shipments = ACTIVE.equals(filter)
                ? shipmentRepository.findByOrder_Customer_IdAndStatusInOrderByIdDesc(
                        customerId,
                        List.of(PENDING_ASSIGNMENT, ASSIGNED, PICKED_UP, IN_TRANSIT)
                )
                : shipmentRepository.findByOrder_Customer_IdAndStatusOrderByIdDesc(
                        customerId,
                        DELIVERED
                );

        // Include active assignment information when it is available
        return shipments.stream()
                .map(shipment -> toResponse(shipment, findActiveAssignment(shipment.getId())))
                .toList();
    }

    // Load one shipment visible to the current user
    public ShipmentResponse getShipmentById(Long shipmentId, Long currentUserId) {
        User currentUser = getUser(currentUserId);
        Shipment shipment = getShipment(shipmentId);
        return getShipmentResponse(shipment, currentUser);
    }

    // Load the shipment created for one order
    public ShipmentResponse getShipmentByOrderId(Long orderId, Long currentUserId) {
        User currentUser = getUser(currentUserId);
        Shipment shipment = shipmentRepository.findByOrder_Id(orderId)
                .orElseThrow(() -> new BaseException(
                        "Shipment not found for this order",
                        HttpStatus.NOT_FOUND
                ));
        return getShipmentResponse(shipment, currentUser);
    }

    // Validate access before returning shipment details
    private ShipmentResponse getShipmentResponse(Shipment shipment, User currentUser) {
        String role = currentUser.getRole() == null
                ? ""
                : currentUser.getRole().toUpperCase();

        switch (role) {
            case "CUSTOMER", "USER" -> requireOwner(shipment, currentUser.getId());
            case "STAFF" -> requireStaffBranch(shipment, currentUser.getId());
            case "DRIVER" -> requireAssignedDriver(shipment.getId(), currentUser.getId());
            default -> throw new BaseException(
                    "You cannot view this shipment",
                    HttpStatus.FORBIDDEN
            );
        }

        Assignment assignment = assignmentRepository
                .findFirstByShipment_IdAndStatusInOrderByIdDesc(
                        shipment.getId(),
                        List.of("PENDING_APPROVAL", APPROVED, COMPLETED)
                )
                .orElse(null);

        return toResponse(shipment, assignment);
    }

    // Move tracking to the next allowed status
    @Transactional
    public ShipmentResponse updateTracking(
            Long shipmentId,
            String status,
            String currentLocation,
            Long currentUserId
    ) {
        getDriver(currentUserId);

        Assignment assignment = assignmentRepository
                .findByShipment_IdAndDriver_UserIdAndStatus(
                        shipmentId,
                        currentUserId,
                        APPROVED
                )
                .orElseThrow(() -> new BaseException(
                        "You cannot update this shipment",
                        HttpStatus.FORBIDDEN
                ));

        Shipment shipment = assignment.getShipment();
        String newStatus = normalizeStatus(status);
        String currentStatus = shipment.getStatus();

        // Allow location refreshes during transit without advancing status
        boolean locationOnly = IN_TRANSIT.equals(currentStatus)
                && IN_TRANSIT.equals(newStatus);
        String expectedStatus = locationOnly ? currentStatus : nextStatus(currentStatus);

        if (!expectedStatus.equals(newStatus)) {
            throw new BaseException(
                    "Shipment status must move from "
                            + currentStatus
                            + " to "
                            + expectedStatus,
                    HttpStatus.BAD_REQUEST
            );
        }

        if (currentLocation == null || currentLocation.isBlank()) {
            throw new BaseException("Current location is required", HttpStatus.BAD_REQUEST);
        }

        if (currentLocation.length() > 200) {
            throw new BaseException(
                    "Current location must not exceed 200 characters",
                    HttpStatus.BAD_REQUEST
            );
        }

        shipment.setStatus(newStatus);
        shipment.setCurrentLocation(currentLocation.trim());
        shipment.setLastUpdatedAt(LocalDateTime.now());

        // Complete the assignment and release resources after delivery
        if (DELIVERED.equals(newStatus)) {
            completeAssignment(assignment);
        }

        return toResponse(shipmentRepository.save(shipment), assignment);
    }

    // Release resources after successful delivery
    private void completeAssignment(Assignment assignment) {
        assignment.setStatus(COMPLETED);
        assignment.getDriver().setStatus(AVAILABLE);
        assignment.getVehicle().setStatus(AVAILABLE);

        // Save the completed assignment and both released resources
        assignmentRepository.save(assignment);
        driverRepository.save(assignment.getDriver());
        vehicleRepository.save(assignment.getVehicle());
    }

    // Find the next allowed shipment status
    private String nextStatus(String currentStatus) {
        return switch (currentStatus) {
            case ASSIGNED -> PICKED_UP;
            case PICKED_UP -> IN_TRANSIT;
            case IN_TRANSIT -> DELIVERED;
            default -> throw new BaseException(
                    "This shipment can no longer be updated",
                    HttpStatus.BAD_REQUEST
            );
        };
    }

    // Convert a shipment status to its stored format
    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new BaseException("Status is required", HttpStatus.BAD_REQUEST);
        }

        return status.trim().toUpperCase();
    }

    // Load one user or return a not-found error
    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BaseException("User not found", HttpStatus.NOT_FOUND));
    }

    // Load a driver profile from its user id
    private Driver getDriver(Long userId) {
        return getDriver(getUser(userId));
    }

    // Validate the role and load its driver profile
    private Driver getDriver(User user) {
        if (user.getRole() == null || !user.getRole().equalsIgnoreCase("DRIVER")) {
            throw new BaseException(
                    "Only drivers can perform this action",
                    HttpStatus.FORBIDDEN
            );
        }

        return driverRepository.findById(user.getId())
                .orElseThrow(() -> new BaseException(
                        "Driver profile not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    // Validate the role and load its staff profile
    private Staff getStaff(Long userId) {
        User user = getUser(userId);

        if (user.getRole() == null || !user.getRole().equalsIgnoreCase("STAFF")) {
            throw new BaseException(
                    "Only staff can perform this action",
                    HttpStatus.FORBIDDEN
            );
        }

        return staffRepository.findById(userId)
                .orElseThrow(() -> new BaseException(
                        "Staff profile not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    // Load one shipment or return a not-found error
    private Shipment getShipment(Long shipmentId) {
        return shipmentRepository.findById(shipmentId)
                .orElseThrow(() -> new BaseException(
                        "Shipment not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    // Ensure the customer owns the selected shipment
    private void requireOwner(Shipment shipment, Long customerId) {
        if (!shipment.getOrder().getCustomer().getId().equals(customerId)) {
            throw new BaseException(
                    "You cannot view this shipment",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Ensure staff and shipment belong to the same branch
    private void requireStaffBranch(Shipment shipment, Long staffId) {
        Staff staff = getStaff(staffId);

        Long shipmentBranchId = shipment.getOrder().getOffering().getBranch().getId();

        if (!shipmentBranchId.equals(staff.getBranch().getId())) {
            throw new BaseException(
                    "You cannot view shipments from another branch",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Ensure the driver has an active shipment assignment
    private void requireAssignedDriver(Long shipmentId, Long driverId) {
        if (!driverRepository.existsById(driverId)) {
            throw new BaseException("Driver profile not found", HttpStatus.NOT_FOUND);
        }

        if (!assignmentRepository.existsByShipment_IdAndDriver_UserIdAndStatusIn(
                shipmentId,
                driverId,
                List.of(APPROVED, COMPLETED)
        )) {
            throw new BaseException(
                    "You cannot view this shipment",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Convert shipment and assignment entities to API data
    private ShipmentResponse toResponse(Shipment shipment, Assignment assignment) {
        return new ShipmentResponse(
                shipment.getId(),
                shipment.getOrder().getId(),
                shipment.getOrder().getCustomer().getId(),
                shipment.getOrder().getCustomer().getName(),
                shipment.getOrder().getPickupAddress(),
                shipment.getOrder().getDeliveryAddress(),
                shipment.getOrder().getWeightKg(),
                shipment.getOrder().getExpectedDeliveryAt(),
                shipment.getStatus(),
                shipment.getCurrentLocation(),
                shipment.getLastUpdatedAt(),
                assignment == null ? null : assignment.getId(),
                assignment == null ? null : assignment.getDriver().getUserId(),
                assignment == null ? null : assignment.getDriver().getUser().getName(),
                assignment == null ? null : assignment.getVehicle().getId(),
                assignment == null ? null : assignment.getVehicle().getType(),
                assignment == null ? null : assignment.getVehicle().getLicensePlate()
        );
    }

    // Find the newest active assignment for a shipment
    private Assignment findActiveAssignment(Long shipmentId) {
        return assignmentRepository
                .findFirstByShipment_IdAndStatusInOrderByIdDesc(
                        shipmentId,
                        List.of("PENDING_APPROVAL", APPROVED, COMPLETED)
                )
                .orElse(null);
    }
}
