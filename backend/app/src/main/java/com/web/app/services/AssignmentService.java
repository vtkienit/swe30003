package com.web.app.services;

import com.web.app.dtos.AssignmentResponse;
import com.web.app.dtos.DriverResponse;
import com.web.app.dtos.VehicleResponse;
import com.web.app.entities.Assignment;
import com.web.app.entities.Driver;
import com.web.app.entities.Shipment;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.entities.Vehicle;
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
import java.time.LocalDate;
import java.util.List;

// Manage driver and vehicle assignments
@Service
public class AssignmentService {

    private static final String AVAILABLE = "AVAILABLE";
    private static final String PENDING_ASSIGNMENT = "PENDING_ASSIGNMENT";
    private static final String ASSIGNED = "ASSIGNED";

    private static final String PENDING_APPROVAL = "PENDING_APPROVAL";
    private static final String APPROVED = "APPROVED";
    private static final String COMPLETED = "COMPLETED";
    private static final String CANCELLED = "CANCELLED";

    private final AssignmentRepository assignmentRepository;
    private final ShipmentRepository shipmentRepository;
    private final DriverRepository driverRepository;
    private final VehicleRepository vehicleRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;

    // Inject repositories used by the assignment workflow
    public AssignmentService(
            AssignmentRepository assignmentRepository,
            ShipmentRepository shipmentRepository,
            DriverRepository driverRepository,
            VehicleRepository vehicleRepository,
            StaffRepository staffRepository,
            UserRepository userRepository
    ) {
        this.assignmentRepository = assignmentRepository;
        this.shipmentRepository = shipmentRepository;
        this.driverRepository = driverRepository;
        this.vehicleRepository = vehicleRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
    }

    // Reserve the first suitable driver and vehicle
    @Transactional
    public AssignmentResponse createAssignment(Long shipmentId, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        Shipment shipment = getShipment(shipmentId);
        requireSameBranch(shipment, staff);

        // Prevent proposals for shipments outside the waiting stage
        if (!PENDING_ASSIGNMENT.equals(shipment.getStatus())) {
            throw new BaseException(
                    "Only shipments waiting for assignment can receive a proposal",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (assignmentRepository.existsByShipment_IdAndStatusIn(
                shipmentId,
                List.of(PENDING_APPROVAL, APPROVED)
        )) {
            throw new BaseException(
                    "This shipment already has an active assignment",
                    HttpStatus.CONFLICT
            );
        }

        Long branchId = staff.getBranch().getId();
        double weightKg = shipment.getOrder().getWeightKg();

        // Reserve the first available driver with a valid licence
        Driver driver = driverRepository
                .findFirstByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
                        branchId,
                        AVAILABLE,
                        LocalDate.now()
                )
                .orElseThrow(() -> new BaseException(
                        "No available driver found",
                        HttpStatus.CONFLICT
                ));

        // Reserve the first vehicle that can carry the order weight
        Vehicle vehicle = vehicleRepository
                .findFirstByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
                        branchId,
                        AVAILABLE,
                        weightKg
                )
                .orElseThrow(() -> new BaseException(
                        "No suitable vehicle found",
                        HttpStatus.CONFLICT
                ));

        Assignment assignment = new Assignment();
        assignment.setShipment(shipment);
        assignment.setDriver(driver);
        assignment.setVehicle(vehicle);
        assignment.setStatus(PENDING_APPROVAL);

        driver.setStatus(PENDING_ASSIGNMENT);
        vehicle.setStatus(PENDING_ASSIGNMENT);

        // Save reserved resource states before the assignment proposal
        driverRepository.save(driver);
        vehicleRepository.save(vehicle);

        return toResponse(assignmentRepository.save(assignment));
    }

    // Load assignments from the staff branch
    public List<AssignmentResponse> getAssignments(String status, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        Long branchId = staff.getBranch().getId();

        List<Assignment> assignments;

        if (status == null || status.isBlank()) {
            assignments = assignmentRepository
                    .findByShipment_Order_Offering_Branch_IdOrderByIdDesc(branchId);
        } else {
            String normalizedStatus = normalizeStatus(status);
            validateStatus(normalizedStatus);
            assignments = assignmentRepository
                    .findByShipment_Order_Offering_Branch_IdAndStatusOrderByIdDesc(
                            branchId,
                            normalizedStatus
                    );
        }

        return assignments.stream()
                .map(this::toResponse)
                .toList();
    }

    // Load one assignment from the current staff branch
    public AssignmentResponse getAssignmentById(Long assignmentId, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        Assignment assignment = getAssignment(assignmentId);
        requireSameBranch(assignment.getShipment(), staff);
        return toResponse(assignment);
    }

    // Load available drivers from the staff branch
    public List<DriverResponse> getAvailableDrivers(Long branchId, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        requireStaffBranch(branchId, staff);

        return driverRepository
                .findByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
                        branchId,
                        AVAILABLE,
                        LocalDate.now()
                )
                .stream()
                .map(this::toDriverResponse)
                .toList();
    }

    // Load vehicles that can carry the shipment weight
    public List<VehicleResponse> getAvailableVehicles(Long branchId, double minCapacityKg, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        requireStaffBranch(branchId, staff);

        if (minCapacityKg <= 0) {
            throw new BaseException(
                    "Minimum capacity must be greater than 0",
                    HttpStatus.BAD_REQUEST
            );
        }

        return vehicleRepository
                .findByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
                        branchId,
                        AVAILABLE,
                        minCapacityKg
                )
                .stream()
                .map(this::toVehicleResponse)
                .toList();
    }

    // Replace reserved resources before approval
    @Transactional
    public AssignmentResponse updateResources(
            Long assignmentId,
            Long driverId,
            Long vehicleId,
            Long currentUserId
    ) {
        Staff staff = getStaff(currentUserId);
        Assignment assignment = getAssignment(assignmentId);
        requireSameBranch(assignment.getShipment(), staff);
        requirePendingApproval(assignment);

        if (driverId == null && vehicleId == null) {
            throw new BaseException(
                    "Driver ID or vehicle ID is required",
                    HttpStatus.BAD_REQUEST
            );
        }

        Driver currentDriver = assignment.getDriver();
        Vehicle currentVehicle = assignment.getVehicle();
        Driver newDriver = currentDriver;
        Vehicle newVehicle = currentVehicle;

        // Validate a replacement only when the driver actually changes
        if (driverId != null && !driverId.equals(currentDriver.getUserId())) {
            newDriver = getAvailableDriver(driverId, staff.getBranch().getId());
        }

        // Validate branch, availability and capacity for a new vehicle
        if (vehicleId != null && !vehicleId.equals(currentVehicle.getId())) {
            newVehicle = getSuitableVehicle(
                    vehicleId,
                    staff.getBranch().getId(),
                    assignment.getShipment().getOrder().getWeightKg()
            );
        }

        // Release the old driver before reserving the replacement
        if (newDriver != currentDriver) {
            currentDriver.setStatus(AVAILABLE);
            newDriver.setStatus(PENDING_ASSIGNMENT);
            assignment.setDriver(newDriver);
            driverRepository.save(currentDriver);
            driverRepository.save(newDriver);
        }

        // Release the old vehicle before reserving the replacement
        if (newVehicle != currentVehicle) {
            currentVehicle.setStatus(AVAILABLE);
            newVehicle.setStatus(PENDING_ASSIGNMENT);
            assignment.setVehicle(newVehicle);
            vehicleRepository.save(currentVehicle);
            vehicleRepository.save(newVehicle);
        }

        return toResponse(assignmentRepository.save(assignment));
    }

    // Approve or cancel a pending assignment
    @Transactional
    public AssignmentResponse updateStatus(Long assignmentId, String status, Long currentUserId) {
        Staff staff = getStaff(currentUserId);
        Assignment assignment = getAssignment(assignmentId);
        requireSameBranch(assignment.getShipment(), staff);

        String normalizedStatus = normalizeStatus(status);

        // Route the decision to its matching workflow operation
        switch (normalizedStatus) {
            case APPROVED -> approveAssignment(assignment, staff);
            case CANCELLED -> cancelAssignment(assignment, staff);
            default -> throw new BaseException(
                    "Status must be APPROVED or CANCELLED",
                    HttpStatus.BAD_REQUEST
            );
        }

        return toResponse(assignmentRepository.save(assignment));
    }

    // Assign reserved resources to the shipment
    private void approveAssignment(Assignment assignment, Staff staff) {
        requirePendingApproval(assignment);

        Driver driver = assignment.getDriver();
        Vehicle vehicle = assignment.getVehicle();

        // Recheck resource suitability because availability may change
        if (!PENDING_ASSIGNMENT.equals(driver.getStatus())
                || driver.getLicenseExpiry().isBefore(LocalDate.now())) {
            throw new BaseException(
                    "The selected driver is no longer suitable",
                    HttpStatus.CONFLICT
            );
        }

        if (!PENDING_ASSIGNMENT.equals(vehicle.getStatus())
                || vehicle.getCapacityKg() < assignment.getShipment().getOrder().getWeightKg()) {
            throw new BaseException(
                    "The selected vehicle is no longer suitable",
                    HttpStatus.CONFLICT
            );
        }

        assignment.setReviewedByStaff(staff.getUser());
        assignment.setStatus(APPROVED);
        assignment.getShipment().setStatus(ASSIGNED);
        driver.setStatus(ASSIGNED);
        vehicle.setStatus(ASSIGNED);

        // Persist every entity changed by assignment approval
        shipmentRepository.save(assignment.getShipment());
        driverRepository.save(driver);
        vehicleRepository.save(vehicle);
    }

    // Release resources from a cancelled proposal
    private void cancelAssignment(Assignment assignment, Staff staff) {
        requirePendingApproval(assignment);

        assignment.setReviewedByStaff(staff.getUser());
        assignment.setStatus(CANCELLED);
        assignment.getShipment().setStatus(PENDING_ASSIGNMENT);
        assignment.getDriver().setStatus(AVAILABLE);
        assignment.getVehicle().setStatus(AVAILABLE);

        // Return the shipment and resources to their available states
        shipmentRepository.save(assignment.getShipment());
        driverRepository.save(assignment.getDriver());
        vehicleRepository.save(assignment.getVehicle());
    }

    // Load an available driver from the required branch
    private Driver getAvailableDriver(Long driverId, Long branchId) {
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new BaseException("Driver not found", HttpStatus.NOT_FOUND));

        if (!driver.getBranch().getId().equals(branchId)
                || !AVAILABLE.equals(driver.getStatus())
                || driver.getLicenseExpiry().isBefore(LocalDate.now())) {
            throw new BaseException(
                    "The selected driver is not available",
                    HttpStatus.CONFLICT
            );
        }

        return driver;
    }

    // Load an available vehicle with enough capacity
    private Vehicle getSuitableVehicle(Long vehicleId, Long branchId, double weightKg) {
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new BaseException("Vehicle not found", HttpStatus.NOT_FOUND));

        if (!vehicle.getBranch().getId().equals(branchId)
                || !AVAILABLE.equals(vehicle.getStatus())
                || vehicle.getCapacityKg() < weightKg) {
            throw new BaseException(
                    "The selected vehicle is not suitable",
                    HttpStatus.CONFLICT
            );
        }

        return vehicle;
    }

    // Load the staff profile and validate its role
    private Staff getStaff(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BaseException("User not found", HttpStatus.NOT_FOUND));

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

    // Load one assignment or return a not-found error
    private Assignment getAssignment(Long assignmentId) {
        return assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new BaseException(
                        "Assignment not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    // Ensure staff and shipment belong to the same branch
    private void requireSameBranch(Shipment shipment, Staff staff) {
        Long shipmentBranchId = shipment.getOrder().getOffering().getBranch().getId();
        Long staffBranchId = staff.getBranch().getId();

        if (!shipmentBranchId.equals(staffBranchId)) {
            throw new BaseException(
                    "You cannot process assignments from another branch",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Ensure staff can access the requested branch
    private void requireStaffBranch(Long branchId, Staff staff) {
        if (!staff.getBranch().getId().equals(branchId)) {
            throw new BaseException(
                    "You cannot view resources from another branch",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Ensure the assignment is waiting for staff review
    private void requirePendingApproval(Assignment assignment) {
        if (!PENDING_APPROVAL.equals(assignment.getStatus())) {
            throw new BaseException(
                    "Only assignments waiting for approval can be changed",
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    // Convert an assignment status to its stored format
    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new BaseException("Status is required", HttpStatus.BAD_REQUEST);
        }

        return status.trim().toUpperCase();
    }

    // Reject statuses outside the assignment workflow
    private void validateStatus(String status) {
        if (!List.of(PENDING_APPROVAL, APPROVED, COMPLETED, CANCELLED).contains(status)) {
            throw new BaseException("Invalid assignment status", HttpStatus.BAD_REQUEST);
        }
    }

    // Convert an assignment entity to API data
    private AssignmentResponse toResponse(Assignment assignment) {
        User staff = assignment.getReviewedByStaff();

        return new AssignmentResponse(
                assignment.getId(),
                assignment.getShipment().getId(),
                assignment.getShipment().getOrder().getId(),
                assignment.getShipment().getOrder().getOffering().getBranch().getId(),
                assignment.getShipment().getOrder().getCustomer().getName(),
                assignment.getShipment().getOrder().getPickupAddress(),
                assignment.getShipment().getOrder().getDeliveryAddress(),
                assignment.getShipment().getOrder().getWeightKg(),
                assignment.getShipment().getOrder().getExpectedDeliveryAt(),
                assignment.getDriver().getUserId(),
                assignment.getDriver().getUser().getName(),
                assignment.getDriver().getLicenseNumber(),
                assignment.getVehicle().getId(),
                assignment.getVehicle().getType(),
                assignment.getVehicle().getLicensePlate(),
                assignment.getVehicle().getCapacityKg(),
                staff == null ? null : staff.getId(),
                staff == null ? null : staff.getName(),
                assignment.getStatus()
        );
    }

    // Convert a driver entity to API data
    private DriverResponse toDriverResponse(Driver driver) {
        return new DriverResponse(
                driver.getUserId(),
                driver.getUser().getName(),
                driver.getBranch().getId(),
                driver.getLicenseNumber(),
                driver.getLicenseExpiry(),
                driver.getStatus()
        );
    }

    // Convert a vehicle entity to API data
    private VehicleResponse toVehicleResponse(Vehicle vehicle) {
        return new VehicleResponse(
                vehicle.getId(),
                vehicle.getBranch().getId(),
                vehicle.getType(),
                vehicle.getCapacityKg(),
                vehicle.getLicensePlate(),
                vehicle.getStatus()
        );
    }
}
