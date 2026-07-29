package com.web.app.services;

import com.web.app.dtos.InvoiceResponse;
import com.web.app.entities.Invoice;
import com.web.app.entities.Payment;
import com.web.app.entities.ShipmentOrder;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.InvoiceRepository;
import com.web.app.repositories.PaymentRepository;
import com.web.app.repositories.StaffRepository;
import com.web.app.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InvoiceService {

    private static final String CONFIRMED = "CONFIRMED";
    private static final String PENDING = "PENDING";
    private static final String PAID = "PAID";
    private static final String SUCCESS = "SUCCESS";
    private static final String FAILED = "FAILED";
    private static final String CASH = "CASH";
    private static final String CARD = "CARD";

    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final StaffRepository staffRepository;

    public InvoiceService(
            InvoiceRepository invoiceRepository,
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            StaffRepository staffRepository
    ) {
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
    }

    @Transactional
    public Invoice createInvoice(ShipmentOrder order) {
        if (!CONFIRMED.equals(order.getStatus())) {
            throw new BaseException(
                    "Invoice can only be created from a confirmed order",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (invoiceRepository.existsByOrder_Id(order.getId())) {
            throw new BaseException(
                    "Invoice already exists for this order",
                    HttpStatus.CONFLICT
            );
        }

        if (order.getEstimatedAmount() == null) {
            throw new BaseException(
                    "Confirmed order must have an estimated amount",
                    HttpStatus.BAD_REQUEST
            );
        }

        Invoice invoice = new Invoice();
        invoice.setOrder(order);
        invoice.setTotalAmount(order.getEstimatedAmount());
        invoice.setStatus(PENDING);
        invoice.setIssuedAt(LocalDateTime.now());

        return invoiceRepository.save(invoice);
    }

    public List<InvoiceResponse> getMyInvoices(Long currentUserId) {
        User customer = getUser(currentUserId);
        requireCustomer(customer);

        return invoiceRepository
                .findByOrder_Customer_IdOrderByIssuedAtDesc(currentUserId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public InvoiceResponse getInvoiceById(Long invoiceId, Long currentUserId) {
        User currentUser = getUser(currentUserId);
        Invoice invoice = getInvoice(invoiceId);
        requireAccess(invoice, currentUser);

        return toResponse(invoice);
    }

    public InvoiceResponse getInvoiceByOrderId(Long orderId, Long currentUserId) {
        User currentUser = getUser(currentUserId);
        Invoice invoice = invoiceRepository.findByOrder_Id(orderId)
                .orElseThrow(() -> new BaseException(
                        "Invoice not found",
                        HttpStatus.NOT_FOUND
                ));
        requireAccess(invoice, currentUser);

        return toResponse(invoice);
    }

    @Transactional
    public InvoiceResponse processPayment(
            Long invoiceId,
            String paymentMethod,
            boolean successful,
            Long currentUserId
    ) {
        User customer = getUser(currentUserId);
        requireCustomer(customer);

        Invoice invoice = getInvoice(invoiceId);
        requireOwner(invoice, currentUserId);

        if (!PENDING.equals(invoice.getStatus())) {
            throw new BaseException(
                    "Only a pending invoice can be paid",
                    HttpStatus.BAD_REQUEST
            );
        }

        String normalizedMethod = normalizePaymentMethod(paymentMethod);
        Payment payment = paymentRepository.findByInvoice_Id(invoiceId)
                .orElseGet(Payment::new);

        payment.setInvoice(invoice);
        payment.setAmount(invoice.getTotalAmount());
        payment.setPaymentMethod(normalizedMethod);
        payment.setStatus(successful ? SUCCESS : FAILED);
        payment.setPaymentDate(LocalDateTime.now());
        paymentRepository.save(payment);

        if (successful) {
            invoice.setStatus(PAID);
        }

        invoiceRepository.save(invoice);
        return toResponse(invoice, payment);
    }

    private Invoice getInvoice(Long invoiceId) {
        return invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new BaseException(
                        "Invoice not found",
                        HttpStatus.NOT_FOUND
                ));
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BaseException("User not found", HttpStatus.NOT_FOUND));
    }

    private void requireAccess(Invoice invoice, User user) {
        if (invoice.getOrder().getCustomer().getId().equals(user.getId())) {
            return;
        }

        if (user.getRole() == null || !user.getRole().equalsIgnoreCase("STAFF")) {
            throw new BaseException("You cannot view this invoice", HttpStatus.FORBIDDEN);
        }

        Staff staff = staffRepository.findById(user.getId())
                .orElseThrow(() -> new BaseException(
                        "Staff profile not found",
                        HttpStatus.NOT_FOUND
                ));

        Long invoiceBranchId = invoice.getOrder().getOffering().getBranch().getId();
        Long staffBranchId = staff.getBranch().getId();

        if (!invoiceBranchId.equals(staffBranchId)) {
            throw new BaseException("You cannot view this invoice", HttpStatus.FORBIDDEN);
        }
    }

    private void requireOwner(Invoice invoice, Long userId) {
        if (!invoice.getOrder().getCustomer().getId().equals(userId)) {
            throw new BaseException("You cannot pay this invoice", HttpStatus.FORBIDDEN);
        }
    }

    private void requireCustomer(User user) {
        String role = user.getRole();

        if (role == null
                || (!role.equalsIgnoreCase("CUSTOMER") && !role.equalsIgnoreCase("USER"))) {
            throw new BaseException("Only customers can perform this action", HttpStatus.FORBIDDEN);
        }
    }

    private String normalizePaymentMethod(String paymentMethod) {
        if (paymentMethod == null || paymentMethod.isBlank()) {
            throw new BaseException("Payment method is required", HttpStatus.BAD_REQUEST);
        }

        String normalizedMethod = paymentMethod.trim().toUpperCase();

        if (!List.of(CASH, CARD).contains(normalizedMethod)) {
            throw new BaseException(
                    "Payment method must be CASH or CARD",
                    HttpStatus.BAD_REQUEST
            );
        }

        return normalizedMethod;
    }

    private InvoiceResponse toResponse(Invoice invoice) {
        Payment payment = paymentRepository.findByInvoice_Id(invoice.getId()).orElse(null);
        return toResponse(invoice, payment);
    }

    private InvoiceResponse toResponse(Invoice invoice, Payment payment) {
        return new InvoiceResponse(
                invoice.getId(),
                invoice.getOrder().getId(),
                invoice.getOrder().getCustomer().getId(),
                invoice.getOrder().getCustomer().getName(),
                invoice.getTotalAmount(),
                invoice.getStatus(),
                invoice.getIssuedAt(),
                payment == null ? null : payment.getId(),
                payment == null ? null : payment.getAmount(),
                payment == null ? null : payment.getPaymentMethod(),
                payment == null ? null : payment.getStatus(),
                payment == null ? null : payment.getPaymentDate()
        );
    }
}
