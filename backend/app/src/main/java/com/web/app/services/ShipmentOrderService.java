package com.web.app.services;

import com.web.app.dtos.ShipmentOrderRequest;
import com.web.app.dtos.ShipmentOrderResponse;
import com.web.app.entities.ShipmentOffering;
import com.web.app.entities.ShipmentOrder;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.ShipmentOfferingRepository;
import com.web.app.repositories.ShipmentOrderRepository;
import com.web.app.repositories.StaffRepository;
import com.web.app.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

// Manage the shipment order workflow
@Service
public class ShipmentOrderService {

    private static final String PENDING_PRICE = "PENDING_PRICE";
    private static final String PRICE_READY = "PRICE_READY";
    private static final String CONFIRMED = "CONFIRMED";
    private static final String REJECTED = "REJECTED";
    private static final String CANCELLED = "CANCELLED";

    private final ShipmentOrderRepository shipmentOrderRepository;
    private final ShipmentOfferingRepository shipmentOfferingRepository;
    private final ShipmentService shipmentService;
    private final InvoiceService invoiceService;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;

    // Inject repositories and follow-up workflow services
    public ShipmentOrderService(
            ShipmentOrderRepository shipmentOrderRepository,
            ShipmentOfferingRepository shipmentOfferingRepository,
            ShipmentService shipmentService,
            InvoiceService invoiceService,
            StaffRepository staffRepository,
            UserRepository userRepository
    ) {
        this.shipmentOrderRepository = shipmentOrderRepository;
        this.shipmentOfferingRepository = shipmentOfferingRepository;
        this.shipmentService = shipmentService;
        this.invoiceService = invoiceService;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
    }

    // Create an order that waits for staff pricing
    @Transactional
    public ShipmentOrderResponse createOrder(ShipmentOrderRequest request, Long currentUserId) {
        User customer = getUser(currentUserId);
        requireCustomer(customer);

        if (request.getOfferingId() == null) {
            throw new BaseException("Shipment offering is required", HttpStatus.BAD_REQUEST);
        }

        ShipmentOffering offering = shipmentOfferingRepository.findById(request.getOfferingId())
                .orElseThrow(() -> new BaseException(
                        "Shipment offering not found",
                        HttpStatus.NOT_FOUND
                ));

        validateWeightLimit(request.getWeightKg(), offering);

        ShipmentOrder order = new ShipmentOrder();
        order.setCustomer(customer);
        order.setOffering(offering);
        updateOrderDetails(order, request);
        order.setStatus(PENDING_PRICE);
        order.setOrderDate(LocalDateTime.now());

        return toResponse(shipmentOrderRepository.save(order));
    }

    // Load all orders owned by the current customer
    public List<ShipmentOrderResponse> getMyOrders(Long currentUserId) {
        User customer = getUser(currentUserId);
        requireCustomer(customer);

        return shipmentOrderRepository
                .findByCustomer_IdOrderByOrderDateDesc(currentUserId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Load orders from the staff branch
    public List<ShipmentOrderResponse> getOrders(String status, Long currentUserId) {
        Staff staff = getStaffProfile(getUser(currentUserId));
        Long branchId = staff.getBranch().getId();

        List<ShipmentOrder> orders;

        if (status == null || status.isBlank()) {
            orders = shipmentOrderRepository
                    .findByOffering_Branch_IdOrderByOrderDateDesc(branchId);
        } else {
            String normalizedStatus = normalizeStatus(status);
            validateStatus(normalizedStatus);
            orders = shipmentOrderRepository
                    .findByOffering_Branch_IdAndStatusOrderByOrderDateDesc(
                            branchId,
                            normalizedStatus
                    );
        }

        return orders.stream()
                .map(this::toResponse)
                .toList();
    }

    // Load one order visible to the current user
    public ShipmentOrderResponse getOrderById(Long orderId, Long currentUserId) {
        User currentUser = getUser(currentUserId);
        ShipmentOrder order = getOrder(orderId);

        boolean isOwner = order.getCustomer().getId().equals(currentUserId);

        if (!isOwner) {
            Staff staff = getStaffProfile(currentUser);
            requireSameBranch(order, staff);
        }

        return toResponse(order);
    }

    // Update order details before staff pricing
    @Transactional
    public ShipmentOrderResponse updateOrder(Long orderId, ShipmentOrderRequest request, Long currentUserId) {
        User customer = getUser(currentUserId);
        requireCustomer(customer);

        ShipmentOrder order = getOrder(orderId);
        requireOwner(order, currentUserId);

        if (!PENDING_PRICE.equals(order.getStatus())) {
            throw new BaseException(
                    "Only orders waiting for pricing can be updated",
                    HttpStatus.BAD_REQUEST
            );
        }

        validateWeightLimit(request.getWeightKg(), order.getOffering());
        updateOrderDetails(order, request);

        return toResponse(shipmentOrderRepository.save(order));
    }

    // Save the price prepared by staff
    @Transactional
    public ShipmentOrderResponse priceOrder(
            Long orderId,
            double distanceKm,
            double estimatedAmount,
            LocalDateTime expectedDeliveryAt,
            Long currentUserId
    ) {
        Staff staff = getStaffProfile(getUser(currentUserId));

        ShipmentOrder order = getOrder(orderId);
        requireSameBranch(order, staff);

        // Accept pricing only while the order waits for staff review
        if (!PENDING_PRICE.equals(order.getStatus())) {
            throw new BaseException(
                    "Only orders waiting for pricing can be priced",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (!Double.isFinite(distanceKm) || distanceKm <= 0) {
            throw new BaseException("Distance must be greater than 0", HttpStatus.BAD_REQUEST);
        }

        if (!Double.isFinite(estimatedAmount) || estimatedAmount <= 0) {
            throw new BaseException(
                    "Estimated amount must be greater than 0",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (expectedDeliveryAt == null
                || !expectedDeliveryAt.isAfter(order.getRequestedPickupAt())) {
            throw new BaseException(
                    "Expected delivery time must be after requested pickup time",
                    HttpStatus.BAD_REQUEST
            );
        }

        // Store the editable staff price and mark it ready for customer review
        order.setDistanceKm(distanceKm);
        order.setExpectedDeliveryAt(expectedDeliveryAt);
        order.setEstimatedAmount(estimatedAmount);
        order.setProcessedByStaff(staff.getUser());
        order.setStatus(PRICE_READY);

        return toResponse(shipmentOrderRepository.save(order));
    }

    // Confirm, cancel or reject an order
    @Transactional
    public ShipmentOrderResponse updateStatus(
            Long orderId,
            String status,
            String rejectionReason,
            Long currentUserId
    ) {
        User currentUser = getUser(currentUserId);
        ShipmentOrder order = getOrder(orderId);
        String normalizedStatus = normalizeStatus(status);

        // Apply the role-specific rules for the requested transition
        switch (normalizedStatus) {
            case CONFIRMED -> confirmOrder(order, currentUser);
            case CANCELLED -> cancelOrder(order, currentUser);
            case REJECTED -> rejectOrder(
                    order,
                    getStaffProfile(currentUser),
                    rejectionReason
            );
            default -> throw new BaseException(
                    "Status must be CONFIRMED, CANCELLED or REJECTED",
                    HttpStatus.BAD_REQUEST
            );
        }

        // Persist the order after its workflow handler finishes
        return toResponse(shipmentOrderRepository.save(order));
    }

    // Create shipment and invoice after confirmation
    private void confirmOrder(ShipmentOrder order, User customer) {
        requireCustomer(customer);
        requireOwner(order, customer.getId());

        if (!PRICE_READY.equals(order.getStatus())) {
            throw new BaseException(
                    "Only an order with a ready price can be confirmed",
                    HttpStatus.BAD_REQUEST
            );
        }

        // Create both downstream records within the same transaction
        order.setStatus(CONFIRMED);
        shipmentService.createShipment(order);
        invoiceService.createInvoice(order);
    }

    // Cancel an order owned by the current customer
    private void cancelOrder(ShipmentOrder order, User customer) {
        requireCustomer(customer);
        requireOwner(order, customer.getId());

        if (!PENDING_PRICE.equals(order.getStatus()) && !PRICE_READY.equals(order.getStatus())) {
            throw new BaseException(
                    "This shipment order can no longer be cancelled",
                    HttpStatus.BAD_REQUEST
            );
        }

        order.setStatus(CANCELLED);
    }

    // Store the reason when staff rejects an order
    private void rejectOrder(ShipmentOrder order, Staff staff, String rejectionReason) {
        requireSameBranch(order, staff);

        if (!PENDING_PRICE.equals(order.getStatus())) {
            throw new BaseException(
                    "Only an order waiting for pricing can be rejected",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (rejectionReason == null || rejectionReason.isBlank()) {
            throw new BaseException(
                    "Rejection reason is required",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (rejectionReason.trim().length() > 300) {
            throw new BaseException(
                    "Rejection reason must not exceed 300 characters",
                    HttpStatus.BAD_REQUEST
            );
        }

        order.setProcessedByStaff(staff.getUser());
        order.setRejectionReason(rejectionReason.trim());
        order.setStatus(REJECTED);
    }

    // Ensure shipment weight fits the selected offering
    private void validateWeightLimit(double weightKg, ShipmentOffering offering) {
        if (weightKg > offering.getMaxWeightKg()) {
            throw new BaseException(
                    "Weight exceeds the shipment offering limit",
                    HttpStatus.BAD_REQUEST
            );
        }
    }

    // Copy editable request values into an order
    private void updateOrderDetails(ShipmentOrder order, ShipmentOrderRequest request) {
        order.setPickupAddress(request.getPickupAddress().trim());
        order.setRequestedPickupAt(request.getRequestedPickupAt());
        order.setDeliveryAddress(request.getDeliveryAddress().trim());
        order.setWeightKg(request.getWeightKg());
    }

    // Load one user or return a not-found error
    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BaseException("User not found", HttpStatus.NOT_FOUND));
    }

    // Load one order or return a not-found error
    private ShipmentOrder getOrder(Long orderId) {
        return shipmentOrderRepository.findById(orderId)
                .orElseThrow(() -> new BaseException(
                        "Shipment order not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    // Ensure the customer owns the selected order
    private void requireOwner(ShipmentOrder order, Long userId) {
        if (!order.getCustomer().getId().equals(userId)) {
            throw new BaseException("You cannot change this shipment order", HttpStatus.FORBIDDEN);
        }
    }

    // Ensure the current account has the customer role
    private void requireCustomer(User user) {
        String role = user.getRole();

        if (role == null
                || (!role.equalsIgnoreCase("CUSTOMER") && !role.equalsIgnoreCase("USER"))) {
            throw new BaseException("Only customers can perform this action", HttpStatus.FORBIDDEN);
        }
    }

    // Ensure the current account has the staff role
    private void requireStaff(User user) {
        if (!isStaff(user)) {
            throw new BaseException("Only staff can perform this action", HttpStatus.FORBIDDEN);
        }
    }

    // Load the staff profile linked to an account
    private Staff getStaffProfile(User user) {
        requireStaff(user);

        return staffRepository.findById(user.getId())
                .orElseThrow(() -> new BaseException(
                        "Staff profile not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    // Ensure staff and order belong to the same branch
    private void requireSameBranch(ShipmentOrder order, Staff staff) {
        Long orderBranchId = order.getOffering().getBranch().getId();
        Long staffBranchId = staff.getBranch().getId();

        if (!orderBranchId.equals(staffBranchId)) {
            throw new BaseException(
                    "You cannot process orders from another branch",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Check whether an account has the staff role
    private boolean isStaff(User user) {
        return user.getRole() != null && user.getRole().equalsIgnoreCase("STAFF");
    }

    // Convert an order status to its stored format
    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new BaseException("Status is required", HttpStatus.BAD_REQUEST);
        }

        return status.trim().toUpperCase();
    }

    // Reject statuses outside the order workflow
    private void validateStatus(String status) {
        if (!List.of(PENDING_PRICE, PRICE_READY, CONFIRMED, REJECTED, CANCELLED).contains(status)) {
            throw new BaseException("Invalid shipment order status", HttpStatus.BAD_REQUEST);
        }
    }

    // Convert an order entity to API data
    private ShipmentOrderResponse toResponse(ShipmentOrder order) {
        User staff = order.getProcessedByStaff();

        return new ShipmentOrderResponse(
                order.getId(),
                order.getCustomer().getId(),
                order.getCustomer().getName(),
                order.getOffering().getId(),
                order.getOffering().getName(),
                order.getOffering().getOriginCity(),
                order.getOffering().getDestinationCity(),
                order.getOffering().getPricePerKm(),
                order.getOffering().getMaxWeightKg(),
                order.getOffering().getBranch().getId(),
                order.getOffering().getBranch().getName(),
                order.getPickupAddress(),
                order.getRequestedPickupAt(),
                order.getDeliveryAddress(),
                order.getExpectedDeliveryAt(),
                order.getWeightKg(),
                order.getDistanceKm(),
                order.getEstimatedAmount(),
                order.getStatus(),
                order.getRejectionReason(),
                order.getOrderDate(),
                staff == null ? null : staff.getId(),
                staff == null ? null : staff.getName()
        );
    }
}
