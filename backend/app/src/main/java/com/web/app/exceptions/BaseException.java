package com.web.app.exceptions;
import lombok.Getter;
import org.springframework.http.HttpStatus;

// Store a readable message with its HTTP status
@Getter
public class BaseException extends RuntimeException {

    private final HttpStatus status;

    // Create one exception for an expected business error
    public BaseException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }
}
