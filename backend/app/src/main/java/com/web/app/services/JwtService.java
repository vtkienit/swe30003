package com.web.app.services;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import java.nio.charset.StandardCharsets;
import java.util.Date;

// Create and validate JWT access tokens
@Service
public class JwtService {

    private static final String SECRET_KEY = "my-super-secret-key-for-jwt-2026-very-long-kien";

    private static final long EXPIRATION_TIME = 7 * 1000 * 60 * 60 * 24;

    // Create a seven-day token for the logged-in user
    public String generateToken(User user) {
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("id", user.getId())
                .claim("role", user.getRole())
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))
                .signWith(Keys.hmacShaKeyFor(SECRET_KEY.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }

    // Read and verify all claims from a token
    private Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(Keys.hmacShaKeyFor(SECRET_KEY.getBytes(StandardCharsets.UTF_8)))
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // Read the role stored in a token
    public String extractRole(String token) {
        try {
            return extractClaims(token).get("role", String.class);
        } catch (Exception e) {
            throw new BaseException("Invalid or expired token", HttpStatus.UNAUTHORIZED);
        }
    }

    // Read the email stored in a token
    public String extractEmail(String token) {
        try {
            return extractClaims(token).getSubject();
        } catch (Exception e) {
            throw new BaseException("Invalid or expired token", HttpStatus.UNAUTHORIZED);
        }
    }

    // Read the user id stored in a token
    public Long extractUserId(String token) {
        try {
            return extractClaims(token).get("id", Long.class);
        } catch (Exception e) {
            throw new BaseException("Invalid or expired token", HttpStatus.UNAUTHORIZED);
        }
    }
}
