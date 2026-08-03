package com.web.app.services;

import com.web.app.dtos.UserLoginRequest;
import com.web.app.dtos.UserLoginResponse;
import com.web.app.entities.Branch;
import com.web.app.entities.Driver;
import com.web.app.entities.Staff;
import com.web.app.entities.User;
import com.web.app.repositories.DriverRepository;
import com.web.app.repositories.StaffRepository;
import com.web.app.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
// Verify login responses for each user role
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private StaffRepository staffRepository;

    @Mock
    private DriverRepository driverRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserService userService;

    // Include branch details for staff and driver logins
    @Test
    void staffAndDriverLoginResponsesIncludeTheirBranch() {
        Branch branch = new Branch();
        branch.setId(2L);
        branch.setName("Ho Chi Minh Branch");
        branch.setAddress("Ho Chi Minh City");

        User staffUser = createUser(3L, "staff@gmail.com", "STAFF");
        Staff staff = new Staff();
        staff.setUserId(3L);
        staff.setUser(staffUser);
        staff.setBranch(branch);

        User driverUser = createUser(4L, "driver@gmail.com", "DRIVER");
        Driver driver = new Driver();
        driver.setUserId(4L);
        driver.setUser(driverUser);
        driver.setBranch(branch);

        mockLogin(staffUser, "staff12");
        mockLogin(driverUser, "driver12");
        when(staffRepository.findById(3L)).thenReturn(Optional.of(staff));
        when(driverRepository.findById(4L)).thenReturn(Optional.of(driver));

        UserLoginResponse staffResponse = userService.login(
                createLoginRequest("staff@gmail.com", "staff12")
        );
        UserLoginResponse driverResponse = userService.login(
                createLoginRequest("driver@gmail.com", "driver12")
        );

        assertEquals(2L, staffResponse.getUser().getBranchId());
        assertEquals("Ho Chi Minh Branch", staffResponse.getUser().getBranchName());
        assertEquals(2L, driverResponse.getUser().getBranchId());
        assertEquals("Ho Chi Minh Branch", driverResponse.getUser().getBranchName());
    }

    // Mock account lookup and password validation
    private void mockLogin(User user, String password) {
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, user.getPassword())).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("token-" + user.getId());
    }

    // Create a user account for a login scenario
    private User createUser(Long id, String email, String role) {
        User user = new User();
        user.setId(id);
        user.setName(role);
        user.setEmail(email);
        user.setPassword("hashed-password-" + id);
        user.setRole(role);
        return user;
    }

    // Create login credentials for a test scenario
    private UserLoginRequest createLoginRequest(String email, String password) {
        UserLoginRequest request = new UserLoginRequest();
        request.setEmail(email);
        request.setPassword(password);
        return request;
    }
}
