package com.web.app.dtos;
import lombok.AllArgsConstructor;
import lombok.Getter;

// Return one readable error message to the frontend
@Getter
@AllArgsConstructor
public class ErrorResponse {

    private final String message;

}
