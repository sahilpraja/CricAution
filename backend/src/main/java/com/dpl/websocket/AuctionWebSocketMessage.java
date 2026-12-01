package com.dpl.websocket;

import com.dpl.dto.auction.AuctionStateResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuctionWebSocketMessage {
    private String eventType; // BID_PLACED, TIMER_TICK, PLAYER_SOLD, PLAYER_UNSOLD, PLAYER_NOMINATED, AUCTION_STARTED
    private String message;
    private AuctionStateResponse state;
    @Builder.Default
    private Instant timestamp = Instant.now();
}
