package com.web.app.dtos;

import lombok.AllArgsConstructor;
import lombok.Getter;

// Return the access token and logged-in user
@Getter
@AllArgsConstructor
public class UserLoginResponse {

    private String token;
    private UserResponse user;
}
