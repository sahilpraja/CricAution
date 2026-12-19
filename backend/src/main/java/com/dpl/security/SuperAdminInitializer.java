package com.dpl.security;

import com.dpl.entity.User;
import com.dpl.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class SuperAdminInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${dpl.admin.username:}")
    private String adminUsername;

    @Value("${dpl.admin.email:}")
    private String adminEmail;

    @Value("${dpl.admin.full-name:Super Admin}")
    private String adminFullName;

    @Value("${dpl.admin.password:}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (adminUsername == null || adminUsername.isBlank()) {
            log.info("Super Admin bootstrap skipped (SUPER_ADMIN_USERNAME not configured).");
            return;
        }

        String trimmedUsername = adminUsername.trim();
        String effectiveEmail = (adminEmail != null && !adminEmail.isBlank())
                ? adminEmail.trim()
                : trimmedUsername + "@cricauction.local";

        Optional<User> existingOpt = userRepository.findByUsername(trimmedUsername)
                .or(() -> userRepository.findByEmail(effectiveEmail));

        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            existing.setRole("ROLE_SUPER_ADMIN");
            if (adminFullName != null && !adminFullName.isBlank()) {
                existing.setFullName(adminFullName.trim());
            }
            if (adminEmail != null && !adminEmail.isBlank()) {
                existing.setEmail(adminEmail.trim());
            }
            if (adminPassword != null && !adminPassword.isBlank()) {
                existing.setPasswordHash(passwordEncoder.encode(adminPassword));
            }
            userRepository.save(existing);
            log.info("Verified Super Admin account: {} (ROLE_SUPER_ADMIN)", existing.getUsername());
            return;
        }

        if (adminPassword == null || adminPassword.isBlank()) {
            log.warn("Super Admin user '{}' does not exist and SUPER_ADMIN_PASSWORD is unset; skipping auto-creation.", trimmedUsername);
            return;
        }

        User superAdmin = User.builder()
                .username(trimmedUsername)
                .email(effectiveEmail)
                .fullName(adminFullName != null && !adminFullName.isBlank() ? adminFullName.trim() : trimmedUsername)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .avatarUrl("https://api.dicebear.com/7.x/bottts/svg?seed=" + trimmedUsername)
                .role("ROLE_SUPER_ADMIN")
                .build();
        userRepository.save(superAdmin);
        log.info("Created Super Admin user: {} (ROLE_SUPER_ADMIN)", trimmedUsername);
    }
}
