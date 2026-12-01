package com.dpl.service;

import com.dpl.dto.auth.AuthResponse;
import com.dpl.dto.auth.LoginRequest;
import com.dpl.dto.auth.RegisterRequest;
import com.dpl.dto.auth.UserProfileResponse;

import java.util.UUID;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    UserProfileResponse getUserProfile(UUID userId);
    UserProfileResponse getUserProfileByUsername(String username);
    UserProfileResponse updateProfile(UUID userId, com.dpl.dto.auth.UpdateProfileRequest request);
    void changePassword(UUID userId, com.dpl.dto.auth.ChangePasswordRequest request);
}
