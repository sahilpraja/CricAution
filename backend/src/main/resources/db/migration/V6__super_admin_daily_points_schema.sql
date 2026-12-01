-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - V6 SUPER ADMIN & DAILY POINTS SCHEMA
-- ============================================================================

-- 1. Ensure Super Admin role on first user
UPDATE users SET role = 'ROLE_SUPER_ADMIN' WHERE username = 'sahil';

-- 2. Enhance AUCTIONS table for Super Admin player selection & limits
ALTER TABLE auctions ADD COLUMN IF NOT EXISTS name VARCHAR(100) DEFAULT 'DPL Official Auction 2025';
ALTER TABLE auctions ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE auctions ADD COLUMN IF NOT EXISTS player_limit INT DEFAULT 30;
ALTER TABLE auctions ADD COLUMN IF NOT EXISTS min_bid_increment_cr NUMERIC(6, 2) DEFAULT 0.20;
ALTER TABLE auctions ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE auctions ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE;

-- 3. AUCTION SELECTED PLAYERS (Super Admin explicitly selects player pool for auction)
CREATE TABLE IF NOT EXISTS auction_selected_players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auction_id UUID NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    selected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_auction_selected_player UNIQUE (auction_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_asp_auction ON auction_selected_players(auction_id);
CREATE INDEX IF NOT EXISTS idx_asp_player ON auction_selected_players(player_id);

-- 4. PLAYER DAILY POINTS (Manual points entered by franchise owners or Super Admin)
CREATE TABLE IF NOT EXISTS player_daily_points (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    franchise_id UUID NOT NULL REFERENCES franchises(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    points_date DATE NOT NULL,
    match_reference VARCHAR(100),
    points NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    entered_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_player_daily_points UNIQUE (franchise_id, player_id, points_date)
);

CREATE INDEX IF NOT EXISTS idx_pdp_franchise ON player_daily_points(franchise_id);
CREATE INDEX IF NOT EXISTS idx_pdp_player ON player_daily_points(player_id);
CREATE INDEX IF NOT EXISTS idx_pdp_date ON player_daily_points(points_date);

-- 5. PLAYER POINTS HISTORY / AUDIT LOG
CREATE TABLE IF NOT EXISTS player_points_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    daily_point_id UUID NOT NULL REFERENCES player_daily_points(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    franchise_id UUID NOT NULL REFERENCES franchises(id) ON DELETE CASCADE,
    old_points NUMERIC(6, 2),
    new_points NUMERIC(6, 2) NOT NULL,
    points_date DATE NOT NULL,
    match_reference VARCHAR(100),
    changed_by UUID NOT NULL REFERENCES users(id),
    change_type VARCHAR(30) NOT NULL, -- INITIAL_ENTRY, EDIT, ADMIN_CORRECTION
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pph_player ON player_points_history(player_id);
CREATE INDEX IF NOT EXISTS idx_pph_franchise ON player_points_history(franchise_id);

-- 6. FINAL SEASON RESULTS & TREAT TRACKER
CREATE TABLE IF NOT EXISTS final_season_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    winner_franchise_id UUID REFERENCES franchises(id),
    runner_up_franchise_id UUID REFERENCES franchises(id),
    third_place_franchise_id UUID REFERENCES franchises(id),
    last_place_franchise_id UUID REFERENCES franchises(id),
    treat_status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, COMPLETED
    treat_date DATE,
    treat_venue VARCHAR(100),
    treat_photo_url VARCHAR(255),
    treat_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_season_results UNIQUE (league_id)
);
