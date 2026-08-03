package com.web.app;

import org.junit.jupiter.api.Test;

// Verify that the Spring Boot application entry point is available
class AppApplicationTests {

    // Confirm the main application class can be loaded
    @Test
    void applicationClassLoads() throws ClassNotFoundException {
        Class.forName("com.web.app.AppApplication");
    }

}
