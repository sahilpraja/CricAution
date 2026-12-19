package com.dpl.config;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Resolves CORS allowed origin patterns cleanly by combining configured origins
 * with standard local development and Vercel deployment patterns.
 */
public final class CorsOriginsHelper {

    private static final List<String> DEFAULT_PATTERNS = List.of(
            "http://localhost:*",
            "http://127.0.0.1:*",
            "https://*.vercel.app",
            "https://cric-aution.vercel.app",
            "https://cric-auction.vercel.app"
    );

    private CorsOriginsHelper() {
    }

    public static List<String> resolvePatterns(String... configuredOriginLists) {
        Set<String> resolved = new LinkedHashSet<>(DEFAULT_PATTERNS);
        if (configuredOriginLists != null) {
            for (String list : configuredOriginLists) {
                if (list == null || list.isBlank()) {
                    continue;
                }
                for (String raw : list.split(",")) {
                    String cleaned = raw.trim().replaceAll("/+$", "");
                    if (!cleaned.isEmpty()) {
                        resolved.add(cleaned);
                    }
                }
            }
        }
        return List.copyOf(resolved);
    }
}
