package com.web.app.services;

import com.web.app.dtos.ShipmentResponse;
import com.web.app.entities.Assignment;
import com.web.app.entities.Branch;
import com.web.app.entities.Driver;
import com.web.app.entities.Shipment;
import com.web.app.entities.ShipmentOffering;
import com.web.app.entities.ShipmentOrder;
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
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
// Verify shipment visibility and tracking business rules
class ShipmentServiceTest {

    @Mock
    private ShipmentRepository shipmentRepository;

    @Mock
    private AssignmentRepository assignmentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private StaffRepository staffRepository;

    @Mock
    private DriverRepository driverRepository;

    @Mock
    private VehicleRepository vehicleRepository;

    @InjectMocks
    private ShipmentService shipmentService;

    // Start a new shipment in pending assignment status
    @Test
    void createShipmentStartsWaitingForAssignment() {
        ShipmentOrder order = createOrder("CONFIRMED");

        when(shipmentRepository.existsByOrder_Id(10L)).thenReturn(false);
        when(shipmentRepository.save(any(Shipment.class)))
                .thenAnswer(invocation -> {
                    Shipment shipment = invocation.getArgument(0);
                    shipment.setId(20L);
                    return shipment;
                });

        Shipment shipment = shipmentService.createShipment(order);

        assertEquals(20L, shipment.getId());
        assertEquals(order, shipment.getOrder());
        assertEquals("PENDING_ASSIGNMENT", shipment.getStatus());
        assertEquals("1 Pickup Street", shipment.getCurrentLocation());
        assertNotNull(shipment.getLastUpdatedAt());
    }

    // Prevent duplicate shipments for the same order
    @Test
    void createShipmentRejectsDuplicateForTheSameOrder() {
        ShipmentOrder order = createOrder("CONFIRMED");

        when(shipmentRepository.existsByOrder_Id(10L)).thenReturn(true);

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentService.createShipment(order)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        assertEquals("Shipment already exists for this order", exception.getMessage());
    }

    // Return only active shipments assigned to a driver
    @Test
    void driverGetsOnlyTheirActiveShipments() {
        Assignment assignment = createAssignment("ASSIGNED");
        Driver driver = assignment.getDriver();

        when(userRepository.findById(driver.getUserId()))
                .thenReturn(Optional.of(driver.getUser()));
        when(driverRepository.findById(driver.getUserId()))
                .thenReturn(Optional.of(driver));
        when(assignmentRepository
                .findByDriver_UserIdAndStatusAndShipment_StatusInOrderByIdDesc(
                        driver.getUserId(),
                        "APPROVED",
                        List.of("ASSIGNED", "PICKED_UP", "IN_TRANSIT")
                ))
                .thenReturn(List.of(assignment));

        List<ShipmentResponse> shipments = shipmentService.getMyShipments(
                "ACTIVE",
                driver.getUserId()
        );

        assertEquals(1, shipments.size());
        assertEquals(assignment.getShipment().getId(), shipments.getFirst().getId());
        assertEquals(driver.getUserId(), shipments.getFirst().getDriverId());
    }

    // Return completed shipments assigned to a driver
    @Test
    void driverGetsTheirCompletedShipments() {
        Assignment assignment = createAssignment("DELIVERED");
        assignment.setStatus("COMPLETED");
        Driver driver = assignment.getDriver();

        when(userRepository.findById(driver.getUserId()))
                .thenReturn(Optional.of(driver.getUser()));
        when(driverRepository.findById(driver.getUserId()))
                .thenReturn(Optional.of(driver));
        when(assignmentRepository
                .findByDriver_UserIdAndStatusAndShipment_StatusOrderByIdDesc(
                        driver.getUserId(),
                        "COMPLETED",
                        "DELIVERED"
                ))
                .thenReturn(List.of(assignment));

        List<ShipmentResponse> shipments = shipmentService.getMyShipments(
                "COMPLETED",
                driver.getUserId()
        );

        assertEquals(1, shipments.size());
        assertEquals("DELIVERED", shipments.getFirst().getStatus());
        assertEquals(assignment.getShipment().getId(), shipments.getFirst().getId());
    }

    // Return only active shipments owned by a customer
    @Test
    void customerGetsOnlyTheirActiveShipments() {
        Assignment assignment = createAssignment("IN_TRANSIT");
        Shipment shipment = assignment.getShipment();
        User customer = shipment.getOrder().getCustomer();

        when(userRepository.findById(customer.getId())).thenReturn(Optional.of(customer));
        when(shipmentRepository.findByOrder_Customer_IdAndStatusInOrderByIdDesc(
                customer.getId(),
                List.of(
                        "PENDING_ASSIGNMENT",
                        "ASSIGNED",
                        "PICKED_UP",
                        "IN_TRANSIT"
                )
        )).thenReturn(List.of(shipment));
        when(assignmentRepository.findFirstByShipment_IdAndStatusInOrderByIdDesc(
                shipment.getId(),
                List.of("PENDING_APPROVAL", "APPROVED", "COMPLETED")
        )).thenReturn(Optional.of(assignment));

        List<ShipmentResponse> shipments = shipmentService.getMyShipments(
                "ACTIVE",
                customer.getId()
        );

        assertEquals(1, shipments.size());
        assertEquals(shipment.getId(), shipments.getFirst().getId());
        assertEquals(customer.getId(), shipments.getFirst().getCustomerId());
        assertEquals("IN_TRANSIT", shipments.getFirst().getStatus());
    }

    // Return delivered shipments owned by a customer
    @Test
    void customerGetsTheirDeliveredShipments() {
        Assignment assignment = createAssignment("DELIVERED");
        assignment.setStatus("COMPLETED");
        Shipment shipment = assignment.getShipment();
        User customer = shipment.getOrder().getCustomer();

        when(userRepository.findById(customer.getId())).thenReturn(Optional.of(customer));
        when(shipmentRepository.findByOrder_Customer_IdAndStatusOrderByIdDesc(
                customer.getId(),
                "DELIVERED"
        )).thenReturn(List.of(shipment));
        when(assignmentRepository.findFirstByShipment_IdAndStatusInOrderByIdDesc(
                shipment.getId(),
                List.of("PENDING_APPROVAL", "APPROVED", "COMPLETED")
        )).thenReturn(Optional.of(assignment));

        List<ShipmentResponse> shipments = shipmentService.getMyShipments(
                "COMPLETED",
                customer.getId()
        );

        assertEquals(1, shipments.size());
        assertEquals(shipment.getId(), shipments.getFirst().getId());
        assertEquals("DELIVERED", shipments.getFirst().getStatus());
    }

    // Move a shipment to its next tracking status
    @Test
    void driverUpdatesShipmentToNextStatus() {
        Assignment assignment = createAssignment("ASSIGNED");
        Driver driver = assignment.getDriver();

        mockApprovedAssignment(assignment);
        when(shipmentRepository.save(assignment.getShipment()))
                .thenReturn(assignment.getShipment());

        ShipmentResponse response = shipmentService.updateTracking(
                assignment.getShipment().getId(),
                "PICKED_UP",
                "Warehouse A",
                driver.getUserId()
        );

        assertEquals("PICKED_UP", response.getStatus());
        assertEquals("Warehouse A", response.getCurrentLocation());
        assertNotNull(response.getLastUpdatedAt());
    }

    // Prevent drivers from skipping tracking stages
    @Test
    void driverCannotSkipTrackingStatus() {
        Assignment assignment = createAssignment("ASSIGNED");
        Driver driver = assignment.getDriver();

        mockApprovedAssignment(assignment);

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentService.updateTracking(
                        assignment.getShipment().getId(),
                        "IN_TRANSIT",
                        "Warehouse A",
                        driver.getUserId()
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals(
                "Shipment status must move from ASSIGNED to PICKED_UP",
                exception.getMessage()
        );
    }

    // Allow location updates while a shipment is in transit
    @Test
    void driverCanUpdateLocationWhileShipmentIsInTransit() {
        Assignment assignment = createAssignment("IN_TRANSIT");
        Driver driver = assignment.getDriver();

        mockApprovedAssignment(assignment);
        when(shipmentRepository.save(assignment.getShipment()))
                .thenReturn(assignment.getShipment());

        ShipmentResponse response = shipmentService.updateTracking(
                assignment.getShipment().getId(),
                "IN_TRANSIT",
                "Highway checkpoint",
                driver.getUserId()
        );

        assertEquals("IN_TRANSIT", response.getStatus());
        assertEquals("Highway checkpoint", response.getCurrentLocation());
        assertEquals("APPROVED", assignment.getStatus());
        assertEquals("ASSIGNED", driver.getStatus());
        assertEquals("ASSIGNED", assignment.getVehicle().getStatus());
    }

    // Complete assignments and release delivered resources
    @Test
    void deliveredShipmentCompletesAssignmentAndReleasesResources() {
        Assignment assignment = createAssignment("IN_TRANSIT");
        Driver driver = assignment.getDriver();
        Vehicle vehicle = assignment.getVehicle();

        mockApprovedAssignment(assignment);
        when(shipmentRepository.save(assignment.getShipment()))
                .thenReturn(assignment.getShipment());

        ShipmentResponse response = shipmentService.updateTracking(
                assignment.getShipment().getId(),
                "DELIVERED",
                "Customer address",
                driver.getUserId()
        );

        assertEquals("DELIVERED", response.getStatus());
        assertEquals("COMPLETED", assignment.getStatus());
        assertEquals("AVAILABLE", driver.getStatus());
        assertEquals("AVAILABLE", vehicle.getStatus());
        verify(assignmentRepository).save(assignment);
        verify(driverRepository).save(driver);
        verify(vehicleRepository).save(vehicle);
    }

    // Allow a customer to load their shipment by order id
    @Test
    void customerGetsShipmentByOrderId() {
        Assignment assignment = createAssignment("ASSIGNED");
        Shipment shipment = assignment.getShipment();
        User customer = shipment.getOrder().getCustomer();

        when(userRepository.findById(customer.getId())).thenReturn(Optional.of(customer));
        when(shipmentRepository.findByOrder_Id(shipment.getOrder().getId()))
                .thenReturn(Optional.of(shipment));
        when(assignmentRepository.findFirstByShipment_IdAndStatusInOrderByIdDesc(
                shipment.getId(),
                List.of("PENDING_APPROVAL", "APPROVED", "COMPLETED")
        )).thenReturn(Optional.of(assignment));

        ShipmentResponse response = shipmentService.getShipmentByOrderId(
                shipment.getOrder().getId(),
                customer.getId()
        );

        assertEquals(shipment.getId(), response.getId());
        assertEquals(shipment.getOrder().getId(), response.getOrderId());
        assertEquals(customer.getId(), response.getCustomerId());
    }

    // Prevent access to another customer's shipment
    @Test
    void customerCannotGetAnotherCustomersShipmentByOrderId() {
        Assignment assignment = createAssignment("ASSIGNED");
        Shipment shipment = assignment.getShipment();
        User otherCustomer = new User();
        otherCustomer.setId(99L);
        otherCustomer.setName("Other Customer");
        otherCustomer.setRole("CUSTOMER");

        when(userRepository.findById(99L)).thenReturn(Optional.of(otherCustomer));
        when(shipmentRepository.findByOrder_Id(shipment.getOrder().getId()))
                .thenReturn(Optional.of(shipment));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentService.getShipmentByOrderId(
                        shipment.getOrder().getId(),
                        99L
                )
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals("You cannot view this shipment", exception.getMessage());
    }

    // Mock repository lookups for an approved assignment
    private void mockApprovedAssignment(Assignment assignment) {
        Driver driver = assignment.getDriver();

        when(userRepository.findById(driver.getUserId()))
                .thenReturn(Optional.of(driver.getUser()));
        when(driverRepository.findById(driver.getUserId()))
                .thenReturn(Optional.of(driver));
        when(assignmentRepository.findByShipment_IdAndDriver_UserIdAndStatus(
                assignment.getShipment().getId(),
                driver.getUserId(),
                "APPROVED"
        )).thenReturn(Optional.of(assignment));
    }

    // Create an assignment with related test entities
    private Assignment createAssignment(String shipmentStatus) {
        Branch branch = new Branch();
        branch.setId(1L);
        branch.setName("Branch");
        branch.setAddress("Branch address");

        ShipmentOffering offering = new ShipmentOffering();
        offering.setId(2L);
        offering.setBranch(branch);

        User customer = new User();
        customer.setId(3L);
        customer.setName("Customer");
        customer.setRole("CUSTOMER");

        ShipmentOrder order = new ShipmentOrder();
        order.setId(4L);
        order.setCustomer(customer);
        order.setOffering(offering);
        order.setPickupAddress("Pickup address");
        order.setDeliveryAddress("Delivery address");

        Shipment shipment = new Shipment();
        shipment.setId(5L);
        shipment.setOrder(order);
        shipment.setStatus(shipmentStatus);
        shipment.setCurrentLocation("Pickup address");
        shipment.setLastUpdatedAt(LocalDateTime.now());

        User driverUser = new User();
        driverUser.setId(6L);
        driverUser.setName("Driver");
        driverUser.setRole("DRIVER");

        Driver driver = new Driver();
        driver.setUserId(6L);
        driver.setUser(driverUser);
        driver.setBranch(branch);
        driver.setLicenseNumber("LICENSE-6");
        driver.setLicenseExpiry(LocalDate.now().plusYears(1));
        driver.setStatus("ASSIGNED");

        Vehicle vehicle = new Vehicle();
        vehicle.setId(7L);
        vehicle.setBranch(branch);
        vehicle.setType("VAN");
        vehicle.setCapacityKg(500.0);
        vehicle.setLicensePlate("PLATE-7");
        vehicle.setStatus("ASSIGNED");

        Assignment assignment = new Assignment();
        assignment.setId(8L);
        assignment.setShipment(shipment);
        assignment.setDriver(driver);
        assignment.setVehicle(vehicle);
        assignment.setStatus("APPROVED");
        return assignment;
    }

    // Create an order entity for a test scenario
    private ShipmentOrder createOrder(String status) {
        ShipmentOrder order = new ShipmentOrder();
        order.setId(10L);
        order.setStatus(status);
        order.setPickupAddress("1 Pickup Street");
        return order;
    }
}
