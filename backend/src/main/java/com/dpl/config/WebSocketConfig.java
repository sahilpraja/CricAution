package com.dpl.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Value("${dpl.cors.allowed-origins:}")
    private String allowedOrigins;

    @Value("${CORS_ALLOWED_ORIGINS:}")
    private String envAllowedOrigins;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // In-memory message broker for sending messages to clients subscribed to /topic
        config.enableSimpleBroker("/topic");
        // Prefix for messages routed to @MessageMapping handler methods
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] patterns = CorsOriginsHelper
                .resolvePatterns(allowedOrigins, envAllowedOrigins)
                .toArray(String[]::new);

        // Register /ws endpoint for SockJS fallback and native WebSockets
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns(patterns)
                .withSockJS();

        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns(patterns);
    }
}
