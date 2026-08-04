package com.web.app.services;

import com.web.app.dtos.ShipmentOrderRequest;
import com.web.app.dtos.ShipmentOrderResponse;
import com.web.app.entities.Branch;
import com.web.app.entities.ShipmentOffering;
import com.web.app.entities.ShipmentOrder;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.ShipmentOfferingRepository;
import com.web.app.repositories.ShipmentOrderRepository;
import com.web.app.repositories.StaffRepository;
import com.web.app.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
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
// Verify the complete shipment order workflow
class ShipmentOrderServiceTest {

    @Mock
    private ShipmentOrderRepository shipmentOrderRepository;

    @Mock
    private ShipmentOfferingRepository shipmentOfferingRepository;

    @Mock
    private ShipmentService shipmentService;

    @Mock
    private InvoiceService invoiceService;

    @Mock
    private StaffRepository staffRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ShipmentOrderService shipmentOrderService;

    // Create new orders in the pending price stage
    @Test
    void createOrderCreatesAnOrderWaitingForPrice() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        ShipmentOffering offering = createOffering(2L, 15.0, 500.0);
        ShipmentOrderRequest request = createRequest(2L, 100.0);

        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(shipmentOfferingRepository.findById(2L)).thenReturn(Optional.of(offering));
        when(shipmentOrderRepository.save(any(ShipmentOrder.class)))
                .thenAnswer(invocation -> {
                    ShipmentOrder order = invocation.getArgument(0);
                    order.setId(3L);
                    return order;
                });

        ShipmentOrderResponse response = shipmentOrderService.createOrder(request, 1L);

        assertEquals(3L, response.getId());
        assertEquals("PENDING_PRICE", response.getStatus());
        assertEquals(100.0, response.getWeightKg());
        assertNull(response.getDistanceKm());
        assertNull(response.getEstimatedAmount());
    }

    // Reject weight above the selected offering limit
    @Test
    void createOrderRejectsWeightAboveOfferingLimit() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        ShipmentOffering offering = createOffering(2L, 15.0, 500.0);
        ShipmentOrderRequest request = createRequest(2L, 501.0);

        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(shipmentOfferingRepository.findById(2L)).thenReturn(Optional.of(offering));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentOrderService.createOrder(request, 1L)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals("Weight exceeds the shipment offering limit", exception.getMessage());
    }

    // Include cancelled orders in the customer order list
    @Test
    void customerAlsoGetsTheirCancelledOrders() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        ShipmentOrder pendingOrder = createOrder(3L, customer, "PENDING_PRICE");
        ShipmentOrder cancelledOrder = createOrder(4L, customer, "CANCELLED");

        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(shipmentOrderRepository.findByCustomer_IdOrderByOrderDateDesc(1L))
                .thenReturn(List.of(cancelledOrder, pendingOrder));

        List<ShipmentOrderResponse> orders = shipmentOrderService.getMyOrders(1L);

        assertEquals(2, orders.size());
        assertEquals("CANCELLED", orders.getFirst().getStatus());
        assertEquals("PENDING_PRICE", orders.get(1).getStatus());
    }

    // Store the amount entered by staff during pricing
    @Test
    void staffPricingStoresStaffEnteredAmount() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        User staff = createUser(4L, "Staff", "STAFF");
        ShipmentOrder order = createOrder(3L, customer, "PENDING_PRICE");
        Staff staffProfile = createStaff(staff, order.getOffering().getBranch());
        LocalDateTime expectedDeliveryAt = order.getRequestedPickupAt().plusHours(5);

        when(userRepository.findById(4L)).thenReturn(Optional.of(staff));
        when(staffRepository.findById(4L)).thenReturn(Optional.of(staffProfile));
        when(shipmentOrderRepository.findById(3L)).thenReturn(Optional.of(order));
        when(shipmentOrderRepository.save(order)).thenReturn(order);

        ShipmentOrderResponse response = shipmentOrderService.priceOrder(
                3L,
                20.0,
                275.0,
                expectedDeliveryAt,
                4L
        );

        assertEquals("PRICE_READY", response.getStatus());
        assertEquals(20.0, response.getDistanceKm());
        assertEquals(275.0, response.getEstimatedAmount());
        assertEquals(4L, response.getProcessedByStaffId());
        assertSame(staffProfile, order.getProcessedByStaff());
    }

    // Return only orders from the staff branch
    @Test
    void staffOnlyGetsOrdersFromTheirBranch() {
        User staff = createUser(4L, "Staff", "STAFF");
        Branch branch = createBranch(5L, "Ho Chi Minh Branch");
        Staff staffProfile = createStaff(staff, branch);

        when(userRepository.findById(4L)).thenReturn(Optional.of(staff));
        when(staffRepository.findById(4L)).thenReturn(Optional.of(staffProfile));
        when(shipmentOrderRepository
                .findByOffering_Branch_IdAndStatusOrderByOrderDateDesc(5L, "PENDING_PRICE"))
                .thenReturn(List.of());

        shipmentOrderService.getOrders("PENDING_PRICE", 4L);

        verify(shipmentOrderRepository)
                .findByOffering_Branch_IdAndStatusOrderByOrderDateDesc(
                        5L,
                        "PENDING_PRICE"
                );
    }

    // Prevent staff from pricing another branch's order
    @Test
    void staffCannotPriceAnOrderFromAnotherBranch() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        User staff = createUser(4L, "Staff", "STAFF");
        ShipmentOrder order = createOrder(3L, customer, "PENDING_PRICE");
        Branch otherBranch = createBranch(6L, "Ha Noi Branch");
        Staff staffProfile = createStaff(staff, otherBranch);

        when(userRepository.findById(4L)).thenReturn(Optional.of(staff));
        when(staffRepository.findById(4L)).thenReturn(Optional.of(staffProfile));
        when(shipmentOrderRepository.findById(3L)).thenReturn(Optional.of(order));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentOrderService.priceOrder(
                        3L,
                        20.0,
                        300.0,
                        order.getRequestedPickupAt().plusHours(5),
                        4L
                )
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals(
                "You cannot process orders from another branch",
                exception.getMessage()
        );
    }

    // Allow confirmation only after staff pricing
    @Test
    void customerCanConfirmOnlyAfterPriceIsReady() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        ShipmentOrder order = createOrder(3L, customer, "PENDING_PRICE");

        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(shipmentOrderRepository.findById(3L)).thenReturn(Optional.of(order));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentOrderService.updateStatus(
                        3L,
                        "CONFIRMED",
                        null,
                        1L
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals("Only an order with a ready price can be confirmed", exception.getMessage());
    }

    // Create a shipment after customer confirmation
    @Test
    void customerConfirmationCreatesShipment() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        ShipmentOrder order = createOrder(3L, customer, "PRICE_READY");

        when(userRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(shipmentOrderRepository.findById(3L)).thenReturn(Optional.of(order));
        when(shipmentOrderRepository.save(order)).thenReturn(order);

        ShipmentOrderResponse response = shipmentOrderService.updateStatus(
                3L,
                "CONFIRMED",
                null,
                1L
        );

        assertEquals("CONFIRMED", response.getStatus());
        verify(shipmentService).createShipment(order);
        verify(invoiceService).createInvoice(order);
    }

    // Store the reason entered during staff rejection
    @Test
    void staffRejectionStoresTheReason() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        User staff = createUser(4L, "Staff", "STAFF");
        ShipmentOrder order = createOrder(3L, customer, "PENDING_PRICE");
        Staff staffProfile = createStaff(staff, order.getOffering().getBranch());

        when(userRepository.findById(4L)).thenReturn(Optional.of(staff));
        when(staffRepository.findById(4L)).thenReturn(Optional.of(staffProfile));
        when(shipmentOrderRepository.findById(3L)).thenReturn(Optional.of(order));
        when(shipmentOrderRepository.save(order)).thenReturn(order);

        ShipmentOrderResponse response = shipmentOrderService.updateStatus(
                3L,
                "REJECTED",
                "Delivery address is outside the supported route",
                4L
        );

        assertEquals("REJECTED", response.getStatus());
        assertEquals(
                "Delivery address is outside the supported route",
                response.getRejectionReason()
        );
        assertEquals(4L, response.getProcessedByStaffId());
        assertSame(staffProfile, order.getProcessedByStaff());
    }

    // Require a reason before staff can reject an order
    @Test
    void staffCannotRejectWithoutAReason() {
        User customer = createUser(1L, "Customer", "CUSTOMER");
        User staff = createUser(4L, "Staff", "STAFF");
        ShipmentOrder order = createOrder(3L, customer, "PENDING_PRICE");
        Staff staffProfile = createStaff(staff, order.getOffering().getBranch());

        when(userRepository.findById(4L)).thenReturn(Optional.of(staff));
        when(staffRepository.findById(4L)).thenReturn(Optional.of(staffProfile));
        when(shipmentOrderRepository.findById(3L)).thenReturn(Optional.of(order));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> shipmentOrderService.updateStatus(
                        3L,
                        "REJECTED",
                        " ",
                        4L
                )
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        assertEquals("Rejection reason is required", exception.getMessage());
    }

    // Create an order request for a test scenario
    private ShipmentOrderRequest createRequest(Long offeringId, double weightKg) {
        ShipmentOrderRequest request = new ShipmentOrderRequest();
        request.setOfferingId(offeringId);
        request.setPickupAddress("1 Pickup Street");
        request.setRequestedPickupAt(LocalDateTime.now().plusDays(1));
        request.setDeliveryAddress("2 Delivery Street");
        request.setWeightKg(weightKg);
        return request;
    }

    // Create an order entity for a test scenario
    private ShipmentOrder createOrder(Long id, User customer, String status) {
        ShipmentOrder order = new ShipmentOrder();
        order.setId(id);
        order.setCustomer(customer);
        order.setOffering(createOffering(2L, 15.0, 500.0));
        order.setPickupAddress("1 Pickup Street");
        order.setRequestedPickupAt(LocalDateTime.now().plusDays(1));
        order.setDeliveryAddress("2 Delivery Street");
        order.setWeightKg(100.0);
        order.setStatus(status);
        order.setOrderDate(LocalDateTime.now());
        return order;
    }

    // Create an offering entity for a test scenario
    private ShipmentOffering createOffering(Long id, double pricePerKm, double maxWeightKg) {
        Branch branch = createBranch(5L, "Ho Chi Minh Branch");

        ShipmentOffering offering = new ShipmentOffering();
        offering.setId(id);
        offering.setBranch(branch);
        offering.setName("Standard Delivery");
        offering.setDescription("Standard shipment offering");
        offering.setOriginCity("Ho Chi Minh City");
        offering.setDestinationCity("Da Nang");
        offering.setPricePerKm(pricePerKm);
        offering.setMaxWeightKg(maxWeightKg);
        return offering;
    }

    // Create a staff profile for a test scenario
    private Staff createStaff(User user, Branch branch) {
        Staff staff = new Staff();
        staff.setUserId(user.getId());
        staff.setUser(user);
        staff.setBranch(branch);
        return staff;
    }

    // Create a branch entity for a test scenario
    private Branch createBranch(Long id, String name) {
        Branch branch = new Branch();
        branch.setId(id);
        branch.setName(name);
        branch.setAddress(name);
        return branch;
    }

    // Create a user account for a test scenario
    private User createUser(Long id, String name, String role) {
        User user = new User();
        user.setId(id);
        user.setName(name);
        user.setEmail(name.toLowerCase() + "@example.com");
        user.setRole(role);
        return user;
    }
}
