package com.web.app.services;

import com.web.app.dtos.InvoiceResponse;
import com.web.app.entities.Branch;
import com.web.app.entities.Invoice;
import com.web.app.entities.Payment;
import com.web.app.entities.ShipmentOffering;
import com.web.app.entities.ShipmentOrder;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.InvoiceRepository;
import com.web.app.repositories.PaymentRepository;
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
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
// Verify invoice creation, access and payment rules
class InvoiceServiceTest {

    @Mock
    private InvoiceRepository invoiceRepository;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private StaffRepository staffRepository;

    @InjectMocks
    private InvoiceService invoiceService;

    // Copy the confirmed order amount into a new invoice
    @Test
    void createInvoiceUsesConfirmedOrderAmount() {
        ShipmentOrder order = createOrder("CONFIRMED");

        when(invoiceRepository.existsByOrder_Id(10L)).thenReturn(false);
        when(invoiceRepository.save(any(Invoice.class)))
                .thenAnswer(invocation -> {
                    Invoice invoice = invocation.getArgument(0);
                    invoice.setId(20L);
                    return invoice;
                });

        Invoice invoice = invoiceService.createInvoice(order);

        assertEquals(20L, invoice.getId());
        assertEquals(300.0, invoice.getTotalAmount());
        assertEquals("PENDING", invoice.getStatus());
    }

    // Prevent duplicate invoices for the same order
    @Test
    void createInvoiceRejectsDuplicateOrder() {
        ShipmentOrder order = createOrder("CONFIRMED");
        when(invoiceRepository.existsByOrder_Id(10L)).thenReturn(true);

        BaseException exception = assertThrows(
                BaseException.class,
                () -> invoiceService.createInvoice(order)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        assertEquals("Invoice already exists for this order", exception.getMessage());
    }

    // Return only invoices owned by the customer
    @Test
    void customerGetsOnlyTheirInvoices() {
        User customer = createUser(3L, "Customer", "CUSTOMER");
        Invoice invoice = createInvoice(customer);

        when(userRepository.findById(3L)).thenReturn(Optional.of(customer));
        when(invoiceRepository.findByOrder_Customer_IdOrderByIssuedAtDesc(3L))
                .thenReturn(List.of(invoice));
        when(paymentRepository.findByInvoice_Id(20L)).thenReturn(Optional.empty());

        List<InvoiceResponse> invoices = invoiceService.getMyInvoices(3L);

        assertEquals(1, invoices.size());
        assertEquals(20L, invoices.getFirst().getId());
        assertNull(invoices.getFirst().getPaymentId());
    }

    // Mark an invoice as paid after successful payment
    @Test
    void successfulPaymentMarksInvoicePaid() {
        User customer = createUser(3L, "Customer", "CUSTOMER");
        Invoice invoice = createInvoice(customer);

        when(userRepository.findById(3L)).thenReturn(Optional.of(customer));
        when(invoiceRepository.findById(20L)).thenReturn(Optional.of(invoice));
        when(paymentRepository.findByInvoice_Id(20L)).thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class)))
                .thenAnswer(invocation -> {
                    Payment payment = invocation.getArgument(0);
                    payment.setId(30L);
                    return payment;
                });
        when(invoiceRepository.save(invoice)).thenReturn(invoice);

        InvoiceResponse response = invoiceService.processPayment(
                20L,
                "card",
                true,
                3L
        );

        assertEquals("PAID", response.getStatus());
        assertEquals("SUCCESS", response.getPaymentStatus());
        assertEquals("CARD", response.getPaymentMethod());
        assertEquals(300.0, response.getPaymentAmount());
        verify(invoiceRepository).save(invoice);
    }

    // Keep an invoice pending after failed payment
    @Test
    void failedPaymentKeepsInvoicePending() {
        User customer = createUser(3L, "Customer", "CUSTOMER");
        Invoice invoice = createInvoice(customer);

        when(userRepository.findById(3L)).thenReturn(Optional.of(customer));
        when(invoiceRepository.findById(20L)).thenReturn(Optional.of(invoice));
        when(paymentRepository.findByInvoice_Id(20L)).thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class)))
                .thenAnswer(invocation -> {
                    Payment payment = invocation.getArgument(0);
                    payment.setId(30L);
                    return payment;
                });
        when(invoiceRepository.save(invoice)).thenReturn(invoice);

        InvoiceResponse response = invoiceService.processPayment(
                20L,
                "CASH",
                false,
                3L
        );

        assertEquals("PENDING", response.getStatus());
        assertEquals("FAILED", response.getPaymentStatus());
    }

    // Prevent payment of another customer's invoice
    @Test
    void customerCannotPayAnotherCustomersInvoice() {
        User owner = createUser(3L, "Owner", "CUSTOMER");
        User otherCustomer = createUser(4L, "Other", "CUSTOMER");
        Invoice invoice = createInvoice(owner);

        when(userRepository.findById(4L)).thenReturn(Optional.of(otherCustomer));
        when(invoiceRepository.findById(20L)).thenReturn(Optional.of(invoice));

        BaseException exception = assertThrows(
                BaseException.class,
                () -> invoiceService.processPayment(
                        20L,
                        "CASH",
                        true,
                        4L
                )
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals("You cannot pay this invoice", exception.getMessage());
    }

    // Allow staff to view invoices from their branch
    @Test
    void staffCanViewInvoiceFromTheirBranch() {
        User customer = createUser(3L, "Customer", "CUSTOMER");
        User staffUser = createUser(4L, "Staff", "STAFF");
        Invoice invoice = createInvoice(customer);
        Staff staff = new Staff();
        staff.setUserId(4L);
        staff.setUser(staffUser);
        staff.setBranch(invoice.getOrder().getOffering().getBranch());

        when(userRepository.findById(4L)).thenReturn(Optional.of(staffUser));
        when(invoiceRepository.findById(20L)).thenReturn(Optional.of(invoice));
        when(staffRepository.findById(4L)).thenReturn(Optional.of(staff));
        when(paymentRepository.findByInvoice_Id(20L)).thenReturn(Optional.empty());

        InvoiceResponse response = invoiceService.getInvoiceById(20L, 4L);

        assertEquals(20L, response.getId());
        assertEquals(3L, response.getCustomerId());
    }

    // Create an invoice entity for a test scenario
    private Invoice createInvoice(User customer) {
        ShipmentOrder order = createOrder("CONFIRMED");
        order.setCustomer(customer);

        Invoice invoice = new Invoice();
        invoice.setId(20L);
        invoice.setOrder(order);
        invoice.setTotalAmount(300.0);
        invoice.setStatus("PENDING");
        invoice.setIssuedAt(LocalDateTime.now());
        return invoice;
    }

    // Create a shipment order for a test scenario
    private ShipmentOrder createOrder(String status) {
        Branch branch = new Branch();
        branch.setId(2L);
        branch.setName("Ho Chi Minh Branch");
        branch.setAddress("Ho Chi Minh City");

        ShipmentOffering offering = new ShipmentOffering();
        offering.setId(5L);
        offering.setBranch(branch);
        offering.setName("Standard Delivery");

        ShipmentOrder order = new ShipmentOrder();
        order.setId(10L);
        order.setCustomer(createUser(3L, "Customer", "CUSTOMER"));
        order.setOffering(offering);
        order.setPickupAddress("1 Pickup Street");
        order.setRequestedPickupAt(LocalDateTime.now().plusDays(1));
        order.setDeliveryAddress("2 Delivery Street");
        order.setWeightKg(100.0);
        order.setEstimatedAmount(300.0);
        order.setStatus(status);
        order.setOrderDate(LocalDateTime.now());
        return order;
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
