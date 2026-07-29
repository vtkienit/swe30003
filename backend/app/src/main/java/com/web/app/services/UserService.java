package com.web.app.services;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import com.web.app.dtos.UserLoginRequest;
import com.web.app.dtos.UserLoginResponse;
import com.web.app.dtos.UserRegisterRequest;
import com.web.app.dtos.UserResponse;
import com.web.app.entities.Branch;
import com.web.app.entities.User;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.DriverRepository;
import com.web.app.repositories.StaffRepository;
import com.web.app.repositories.UserRepository;
import org.springframework.http.HttpStatus;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final DriverRepository driverRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(
            UserRepository userRepository,
            StaffRepository staffRepository,
            DriverRepository driverRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.driverRepository = driverRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public UserResponse createUser(UserRegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BaseException("Email already exists", HttpStatus.CONFLICT);
        }

        User user = new User();

        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setRole("CUSTOMER");

        // hash password
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        User savedUser = userRepository.save(user);

        return toResponse(savedUser);
    }

    public UserLoginResponse login(UserLoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BaseException( "Invalid email or password", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BaseException(
                    "Invalid email or password",
                    HttpStatus.UNAUTHORIZED
            );
        }

        String token = jwtService.generateToken(user);

        UserResponse userResponse = toResponse(user);

        return new UserLoginResponse(token, userResponse);
    }

    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public UserResponse getUserByEmail(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BaseException("User not found", HttpStatus.NOT_FOUND));

        return toResponse(user);
    }

    private UserResponse toResponse(User user) {
        Branch branch = getBranch(user);

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                branch == null ? null : branch.getId(),
                branch == null ? null : branch.getName()
        );
    }

    private Branch getBranch(User user) {
        if (user.getRole() != null && user.getRole().equalsIgnoreCase("STAFF")) {
            return staffRepository.findById(user.getId())
                    .map(staff -> staff.getBranch())
                    .orElse(null);
        }

        if (user.getRole() != null && user.getRole().equalsIgnoreCase("DRIVER")) {
            return driverRepository.findById(user.getId())
                    .map(driver -> driver.getBranch())
                    .orElse(null);
        }

        return null;
    }

}
