package com.dpl.security;

import com.dpl.entity.User;
import com.dpl.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class SuperAdminInitializerTest {

    @Test
    void createsSuperAdminWithDefaultEmailWhenOnlyUsernameAndPasswordConfigured() {
        UserRepository repo = mock(UserRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        when(repo.findByUsername("cricadmin")).thenReturn(Optional.empty());
        when(repo.findByEmail("cricadmin@cricauction.local")).thenReturn(Optional.empty());
        when(repo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        SuperAdminInitializer initializer = new SuperAdminInitializer(repo, encoder);
        ReflectionTestUtils.setField(initializer, "adminUsername", "cricadmin");
        ReflectionTestUtils.setField(initializer, "adminEmail", "");
        ReflectionTestUtils.setField(initializer, "adminFullName", "Super Admin");
        ReflectionTestUtils.setField(initializer, "adminPassword", "TestPass#123");

        initializer.run(new DefaultApplicationArguments());

        verify(repo).save(argThat(user ->
                "cricadmin".equals(user.getUsername())
                        && "cricadmin@cricauction.local".equals(user.getEmail())
                        && "ROLE_SUPER_ADMIN".equals(user.getRole())
                        && encoder.matches("TestPass#123", user.getPasswordHash())
        ));
    }

    @Test
    void updatesPasswordAndPromotesExistingUser() {
        UserRepository repo = mock(UserRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        User existing = User.builder()
                .username("cricadmin")
                .email("old@example.com")
                .fullName("Old Name")
                .passwordHash(encoder.encode("OldPass"))
                .role("ROLE_USER")
                .build();
        when(repo.findByUsername("cricadmin")).thenReturn(Optional.of(existing));
        when(repo.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        SuperAdminInitializer initializer = new SuperAdminInitializer(repo, encoder);
        ReflectionTestUtils.setField(initializer, "adminUsername", "cricadmin");
        ReflectionTestUtils.setField(initializer, "adminEmail", "");
        ReflectionTestUtils.setField(initializer, "adminFullName", "Super Admin");
        ReflectionTestUtils.setField(initializer, "adminPassword", "NewPass#456");

        initializer.run(new DefaultApplicationArguments());

        assertEquals("ROLE_SUPER_ADMIN", existing.getRole());
        assertTrue(encoder.matches("NewPass#456", existing.getPasswordHash()));
        verify(repo).save(existing);
    }
}
