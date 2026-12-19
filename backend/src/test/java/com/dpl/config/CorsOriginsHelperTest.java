package com.dpl.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CorsOriginsHelperTest {

    @Test
    void mergesConfiguredOriginsWithVercelPatterns() {
        List<String> patterns = CorsOriginsHelper.resolvePatterns("https://cric-aution.vercel.app/", "");

        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(patterns);
        config.setAllowedMethods(List.of("GET", "POST", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        MockHttpServletRequest req1 = new MockHttpServletRequest("OPTIONS", "/api/auth/register");
        req1.addHeader("Origin", "https://cric-aution.vercel.app");
        CorsConfiguration matched1 = source.getCorsConfiguration(req1);
        assertNotNull(matched1);
        assertEquals("https://cric-aution.vercel.app", matched1.checkOrigin("https://cric-aution.vercel.app"));

        MockHttpServletRequest req2 = new MockHttpServletRequest("OPTIONS", "/api/auth/register");
        req2.addHeader("Origin", "https://cric-auction.vercel.app");
        CorsConfiguration matched2 = source.getCorsConfiguration(req2);
        assertNotNull(matched2);
        assertEquals("https://cric-auction.vercel.app", matched2.checkOrigin("https://cric-auction.vercel.app"));
    }
}
