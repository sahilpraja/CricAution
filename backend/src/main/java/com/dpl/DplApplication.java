package com.dpl;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DplApplication {

    public static void main(String[] args) {
        SpringApplication.run(DplApplication.class, args);
    }
}
