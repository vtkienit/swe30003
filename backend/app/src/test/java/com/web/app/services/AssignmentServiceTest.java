package com.web.app.services;

import com.web.app.dtos.AssignmentResponse;
import com.web.app.dtos.DriverResponse;
import com.web.app.dtos.VehicleResponse;
import com.web.app.entities.Assignment;
import com.web.app.entities.Branch;
import com.web.app.entities.Driver;
import com.web.app.entities.Shipment;
import com.web.app.entities.ShipmentOffering;
import com.web.app.entities.ShipmentOrder;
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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
// Verify driver and vehicle assignment business rules
class AssignmentServiceTest {

    @Mock
    private AssignmentRepository assignmentRepository;

    @Mock
    private ShipmentRepository shipmentRepository;

    @Mock
    private DriverRepository driverRepository;

    @Mock
    private VehicleRepository vehicleRepository;

    @Mock
    private StaffRepository staffRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AssignmentService assignmentService;

    // Reserve suitable resources when creating an assignment
    @Test
    void createAssignmentReservesSuitableResources() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        Shipment shipment = createShipment(3L, branch, 400.0);
        Driver driver = createDriver(4L, branch, "AVAILABLE");
        Vehicle vehicle = createVehicle(5L, branch, 500.0, "AVAILABLE");

        mockStaff(staff);
        when(shipmentRepository.findById(3L)).thenReturn(Optional.of(shipment));
        when(assignmentRepository.existsByShipment_IdAndStatusIn(
                3L,
                List.of("PENDING_APPROVAL", "APPROVED")
        )).thenReturn(false);
        when(driverRepository
                .findFirstByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
                        1L,
                        "AVAILABLE",
                        LocalDate.now()
                )).thenReturn(Optional.of(driver));
        when(vehicleRepository
                .findFirstByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
                        1L,
                        "AVAILABLE",
                        400.0
                )).thenReturn(Optional.of(vehicle));
        when(assignmentRepository.save(any(Assignment.class)))
                .thenAnswer(invocation -> {
                    Assignment assignment = invocation.getArgument(0);
                    assignment.setId(6L);
                    return assignment;
                });

        AssignmentResponse response = assignmentService.createAssignment(3L, 2L);

        assertEquals(6L, response.getId());
        assertEquals("PENDING_APPROVAL", response.getStatus());
        assertEquals("PENDING_ASSIGNMENT", driver.getStatus());
        assertEquals("PENDING_ASSIGNMENT", vehicle.getStatus());
        assertNull(response.getReviewedByStaffId());
    }

    // Prevent staff from assigning shipments in another branch
    @Test
    void staffCannotCreateAssignmentForAnotherBranch() {
        Branch staffBranch = createBranch(1L);
        Branch shipmentBranch = createBranch(9L);
        Staff staff = createStaff(2L, staffBranch);
        Shipment shipment = createShipment(3L, shipmentBranch, 400.0);

        mockStaff(staff);
        when(shipmentRepository.findById(3L)).thenReturn(Optional.of(shipment));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> assignmentService.createAssignment(3L, 2L)
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals(
                "You cannot process assignments from another branch",
                exception.getMessage()
        );
    }

    // Release the old driver when assignment resources change
    @Test
    void updateResourcesReleasesOldDriverAndReservesNewDriver() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        Shipment shipment = createShipment(3L, branch, 400.0);
        Driver oldDriver = createDriver(4L, branch, "PENDING_ASSIGNMENT");
        Driver newDriver = createDriver(7L, branch, "AVAILABLE");
        Vehicle vehicle = createVehicle(5L, branch, 500.0, "PENDING_ASSIGNMENT");
        Assignment assignment = createAssignment(
                6L,
                shipment,
                oldDriver,
                vehicle,
                "PENDING_APPROVAL"
        );

        mockStaff(staff);
        when(assignmentRepository.findById(6L)).thenReturn(Optional.of(assignment));
        when(driverRepository.findById(7L)).thenReturn(Optional.of(newDriver));
        when(assignmentRepository.save(assignment)).thenReturn(assignment);

        AssignmentResponse response = assignmentService.updateResources(
                6L,
                7L,
                null,
                2L
        );

        assertEquals(7L, response.getDriverId());
        assertEquals("AVAILABLE", oldDriver.getStatus());
        assertEquals("PENDING_ASSIGNMENT", newDriver.getStatus());
        verify(driverRepository).save(oldDriver);
        verify(driverRepository).save(newDriver);
    }

    // Assign approved resources to the shipment
    @Test
    void approveAssignmentAssignsShipmentDriverAndVehicle() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        Shipment shipment = createShipment(3L, branch, 400.0);
        Driver driver = createDriver(4L, branch, "PENDING_ASSIGNMENT");
        Vehicle vehicle = createVehicle(5L, branch, 500.0, "PENDING_ASSIGNMENT");
        Assignment assignment = createAssignment(
                6L,
                shipment,
                driver,
                vehicle,
                "PENDING_APPROVAL"
        );

        mockStaff(staff);
        when(assignmentRepository.findById(6L)).thenReturn(Optional.of(assignment));
        when(assignmentRepository.save(assignment)).thenReturn(assignment);

        AssignmentResponse response = assignmentService.updateStatus(
                6L,
                "APPROVED",
                2L
        );

        assertEquals("APPROVED", response.getStatus());
        assertEquals(2L, response.getReviewedByStaffId());
        assertSame(staff, assignment.getReviewedByStaff());
        assertEquals("ASSIGNED", shipment.getStatus());
        assertEquals("ASSIGNED", driver.getStatus());
        assertEquals("ASSIGNED", vehicle.getStatus());
    }

    // Release reserved resources after cancellation
    @Test
    void cancelAssignmentReleasesResources() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        Shipment shipment = createShipment(3L, branch, 400.0);
        Driver driver = createDriver(4L, branch, "PENDING_ASSIGNMENT");
        Vehicle vehicle = createVehicle(5L, branch, 500.0, "PENDING_ASSIGNMENT");
        Assignment assignment = createAssignment(
                6L,
                shipment,
                driver,
                vehicle,
                "PENDING_APPROVAL"
        );

        mockStaff(staff);
        when(assignmentRepository.findById(6L)).thenReturn(Optional.of(assignment));
        when(assignmentRepository.save(assignment)).thenReturn(assignment);

        AssignmentResponse response = assignmentService.updateStatus(
                6L,
                "CANCELLED",
                2L
        );

        assertEquals("CANCELLED", response.getStatus());
        assertSame(staff, assignment.getReviewedByStaff());
        assertEquals("PENDING_ASSIGNMENT", shipment.getStatus());
        assertEquals("AVAILABLE", driver.getStatus());
        assertEquals("AVAILABLE", vehicle.getStatus());
    }

    // Return available drivers from the staff branch
    @Test
    void staffGetsAvailableDriversFromTheirBranch() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        Driver driver = createDriver(4L, branch, "AVAILABLE");

        mockStaff(staff);
        when(driverRepository
                .findByBranch_IdAndStatusAndLicenseExpiryGreaterThanEqualOrderByUserId(
                        1L,
                        "AVAILABLE",
                        LocalDate.now()
                ))
                .thenReturn(List.of(driver));

        List<DriverResponse> drivers = assignmentService.getAvailableDrivers(1L, 2L);

        assertEquals(1, drivers.size());
        assertEquals(4L, drivers.getFirst().getId());
        assertEquals("Driver 4", drivers.getFirst().getName());
        assertEquals("LICENSE-4", drivers.getFirst().getLicenseNumber());
    }

    // Prevent staff from loading another branch's resources
    @Test
    void staffCannotGetResourcesFromAnotherBranch() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        mockStaff(staff);

        BaseException exception = assertThrows(
                BaseException.class,
                () -> assignmentService.getAvailableDrivers(9L, 2L)
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals(
                "You cannot view resources from another branch",
                exception.getMessage()
        );
    }

    // Return vehicles that meet the required capacity
    @Test
    void staffGetsAvailableVehiclesWithEnoughCapacity() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        Vehicle vehicle = createVehicle(5L, branch, 500.0, "AVAILABLE");

        mockStaff(staff);
        when(vehicleRepository
                .findByBranch_IdAndStatusAndCapacityKgGreaterThanEqualOrderById(
                        1L,
                        "AVAILABLE",
                        400.0
                ))
                .thenReturn(List.of(vehicle));

        List<VehicleResponse> vehicles = assignmentService.getAvailableVehicles(
                1L,
                400.0,
                2L
        );

        assertEquals(1, vehicles.size());
        assertEquals(5L, vehicles.getFirst().getId());
        assertEquals(500.0, vehicles.getFirst().getCapacityKg());
        assertEquals("PLATE-5", vehicles.getFirst().getLicensePlate());
    }

    // Reject non-positive minimum vehicle capacity
    @Test
    void availableVehiclesRequirePositiveMinimumCapacity() {
        Branch branch = createBranch(1L);
        Staff staff = createStaff(2L, branch);
        mockStaff(staff);

        BaseException exception = assertThrows(
                BaseException.class,
                () -> assignmentService.getAvailableVehicles(1L, 0, 2L)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals(
                "Minimum capacity must be greater than 0",
                exception.getMessage()
        );
    }

    // Mock the staff account and profile lookups
    private void mockStaff(Staff staff) {
        when(userRepository.findById(staff.getUserId()))
                .thenReturn(Optional.of(staff.getUser()));
        when(staffRepository.findById(staff.getUserId()))
                .thenReturn(Optional.of(staff));
    }

    // Create an assignment entity for a test scenario
    private Assignment createAssignment(
            Long id,
            Shipment shipment,
            Driver driver,
            Vehicle vehicle,
            String status
    ) {
        Assignment assignment = new Assignment();
        assignment.setId(id);
        assignment.setShipment(shipment);
        assignment.setDriver(driver);
        assignment.setVehicle(vehicle);
        assignment.setStatus(status);
        return assignment;
    }

    // Create a shipment entity for a test scenario
    private Shipment createShipment(Long id, Branch branch, double weightKg) {
        ShipmentOffering offering = new ShipmentOffering();
        offering.setId(10L);
        offering.setBranch(branch);

        User customer = createUser(11L, "Customer", "CUSTOMER");

        ShipmentOrder order = new ShipmentOrder();
        order.setId(12L);
        order.setCustomer(customer);
        order.setOffering(offering);
        order.setWeightKg(weightKg);

        Shipment shipment = new Shipment();
        shipment.setId(id);
        shipment.setOrder(order);
        shipment.setStatus("PENDING_ASSIGNMENT");
        return shipment;
    }

    // Create a driver entity for a test scenario
    private Driver createDriver(Long id, Branch branch, String status) {
        Driver driver = new Driver();
        driver.setUserId(id);
        driver.setUser(createUser(id, "Driver " + id, "DRIVER"));
        driver.setBranch(branch);
        driver.setLicenseNumber("LICENSE-" + id);
        driver.setLicenseExpiry(LocalDate.now().plusYears(1));
        driver.setStatus(status);
        return driver;
    }

    // Create a vehicle entity for a test scenario
    private Vehicle createVehicle(
            Long id,
            Branch branch,
            double capacityKg,
            String status
    ) {
        Vehicle vehicle = new Vehicle();
        vehicle.setId(id);
        vehicle.setBranch(branch);
        vehicle.setType("VAN");
        vehicle.setCapacityKg(capacityKg);
        vehicle.setLicensePlate("PLATE-" + id);
        vehicle.setStatus(status);
        return vehicle;
    }

    // Create a staff profile for a test scenario
    private Staff createStaff(Long id, Branch branch) {
        Staff staff = new Staff();
        staff.setUserId(id);
        staff.setUser(createUser(id, "Staff", "STAFF"));
        staff.setBranch(branch);
        return staff;
    }

    // Create a user account for a test scenario
    private User createUser(Long id, String name, String role) {
        User user = new User();
        user.setId(id);
        user.setName(name);
        user.setRole(role);
        return user;
    }

    // Create a branch entity for a test scenario
    private Branch createBranch(Long id) {
        Branch branch = new Branch();
        branch.setId(id);
        branch.setName("Branch " + id);
        branch.setAddress("Address " + id);
        return branch;
    }
}
