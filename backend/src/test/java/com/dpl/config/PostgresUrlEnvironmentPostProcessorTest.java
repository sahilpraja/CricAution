package com.dpl.config;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PostgresUrlEnvironmentPostProcessorTest {

    @Test
    void convertsNeonPostgresUriToJdbcProperties() {
        Map<String, Object> result = PostgresUrlEnvironmentPostProcessor.parseIfNeeded(
                "postgresql://myuser:my%40pass@ep-cool-host.us-east-2.aws.neon.tech/cricauction?sslmode=require",
                "",
                ""
        );

        assertEquals(
                "jdbc:postgresql://ep-cool-host.us-east-2.aws.neon.tech/cricauction?sslmode=require",
                result.get("spring.datasource.url")
        );
        assertEquals("myuser", result.get("spring.datasource.username"));
        assertEquals("my@pass", result.get("spring.datasource.password"));
    }

    @Test
    void leavesJdbcUrlUntouched() {
        Map<String, Object> result = PostgresUrlEnvironmentPostProcessor.parseIfNeeded(
                "jdbc:postgresql://localhost:5433/dpl_db",
                "postgres",
                "secret"
        );
        assertTrue(result.isEmpty());
    }
}
