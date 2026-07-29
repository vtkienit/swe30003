package com.web.app;

import org.junit.jupiter.api.Test;

class AppApplicationTests {

    @Test
    void applicationClassLoads() throws ClassNotFoundException {
        Class.forName("com.web.app.AppApplication");
    }

}
