-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - AUCTION SCHEMA (V2)
-- ============================================================================

-- 1. AUCTIONS TABLE
CREATE TABLE IF NOT EXISTS auctions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'NOT_STARTED', -- NOT_STARTED, IN_PROGRESS, PAUSED, COMPLETED
    current_lot_id UUID,
    timer_seconds INT NOT NULL DEFAULT 20,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_auction UNIQUE (league_id)
);

-- 2. AUCTION LOTS (One lot per nominated player in the auction session)
CREATE TABLE IF NOT EXISTS auction_lots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    lot_number INT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, IN_AUCTION, SOLD, UNSOLD
    starting_price_cr NUMERIC(6, 2) NOT NULL,
    current_bid_cr NUMERIC(6, 2) NOT NULL,
    winning_franchise_id UUID REFERENCES franchises(id),
    timer_expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_auction_player UNIQUE (auction_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_auction_lots_status ON auction_lots(status);
CREATE INDEX IF NOT EXISTS idx_auction_lots_auction ON auction_lots(auction_id);

-- 3. AUCTION BIDS (Full audit history of every bid placed)
CREATE TABLE IF NOT EXISTS auction_bids (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auction_lot_id UUID NOT NULL REFERENCES auction_lots(id) ON DELETE CASCADE,
    franchise_id UUID NOT NULL REFERENCES franchises(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bid_amount_cr NUMERIC(6, 2) NOT NULL,
    placed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bids_lot ON auction_bids(auction_lot_id);
CREATE INDEX IF NOT EXISTS idx_bids_placed ON auction_bids(placed_at);

-- 4. PLAYER PURCHASES (Roster acquisitions)
CREATE TABLE IF NOT EXISTS player_purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    franchise_id UUID NOT NULL REFERENCES franchises(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    purchase_price_cr NUMERIC(6, 2) NOT NULL,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_player_purchase UNIQUE (league_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_franchise ON player_purchases(franchise_id);
CREATE INDEX IF NOT EXISTS idx_purchases_league ON player_purchases(league_id);
