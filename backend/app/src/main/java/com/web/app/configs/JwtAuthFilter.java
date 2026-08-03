package com.web.app.configs;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import com.web.app.services.JwtService;
import java.io.IOException;
import java.util.List;

// Read JWT data before protected requests reach controllers
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    // Inject JWT parsing operations
    public JwtAuthFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    // Authenticate a request when it contains a valid token
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        // Authenticate requests that include a bearer token
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);

            Long userId = jwtService.extractUserId(token);
            String role = jwtService.extractRole(token);

            // Avoid replacing authentication already created upstream
            if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {

                // Convert the stored role into a Spring Security authority
                List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()));

                Authentication auth = new UsernamePasswordAuthenticationToken(
                        userId,
                        null,
                        authorities
                );

                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }

        // Continue to the controller or the next security filter
        filterChain.doFilter(request, response);
    }
}
