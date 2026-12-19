package com.dpl.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Normalizes raw postgresql:// or postgres:// connection URIs (e.g. from Neon or Render)
 * into Spring-compatible jdbc:postgresql:// datasource properties when needed.
 */
public class PostgresUrlEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String rawUrl = environment.getProperty("spring.datasource.url");
        if (rawUrl == null || rawUrl.isBlank()) {
            return;
        }

        Map<String, Object> overrides = parseIfNeeded(
                rawUrl.trim(),
                environment.getProperty("spring.datasource.username"),
                environment.getProperty("spring.datasource.password")
        );

        if (!overrides.isEmpty()) {
            environment.getPropertySources().addFirst(
                    new MapPropertySource("normalizedPostgresDatasource", overrides)
            );
        }
    }

    static Map<String, Object> parseIfNeeded(String rawUrl, String existingUser, String existingPass) {
        Map<String, Object> overrides = new HashMap<>();
        if (!(rawUrl.startsWith("postgresql://") || rawUrl.startsWith("postgres://"))) {
            return overrides;
        }

        URI uri = URI.create(rawUrl);
        StringBuilder jdbc = new StringBuilder("jdbc:postgresql://").append(uri.getHost());
        if (uri.getPort() != -1) {
            jdbc.append(":").append(uri.getPort());
        }
        if (uri.getPath() != null) {
            jdbc.append(uri.getPath());
        }
        if (uri.getRawQuery() != null && !uri.getRawQuery().isBlank()) {
            jdbc.append("?").append(uri.getRawQuery());
        }
        overrides.put("spring.datasource.url", jdbc.toString());

        String userInfo = uri.getRawUserInfo();
        if (userInfo != null && !userInfo.isBlank()) {
            int colon = userInfo.indexOf(':');
            String user = colon >= 0 ? userInfo.substring(0, colon) : userInfo;
            String pass = colon >= 0 ? userInfo.substring(colon + 1) : "";
            if (existingUser == null || existingUser.isBlank()) {
                overrides.put("spring.datasource.username", URLDecoder.decode(user, StandardCharsets.UTF_8));
            }
            if ((existingPass == null || existingPass.isBlank()) && !pass.isEmpty()) {
                overrides.put("spring.datasource.password", URLDecoder.decode(pass, StandardCharsets.UTF_8));
            }
        }
        return overrides;
    }
}
