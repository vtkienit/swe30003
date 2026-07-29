package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class DriverResponse {

    private Long id;
    private String name;
    private Long branchId;
    private String licenseNumber;
    private LocalDate licenseExpiry;
    private String status;
}
