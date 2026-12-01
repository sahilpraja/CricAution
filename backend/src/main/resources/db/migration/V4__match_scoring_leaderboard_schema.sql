-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - MATCHES, SCORING & LEADERBOARD SCHEMA (V4)
-- ============================================================================

-- 1. SCORING RULES TABLE
CREATE TABLE IF NOT EXISTS scoring_rules (
    rule_code VARCHAR(50) PRIMARY KEY,
    category VARCHAR(30) NOT NULL, -- BATTING, BOWLING, FIELDING, OTHER
    description VARCHAR(255) NOT NULL,
    points NUMERIC(6, 2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed Official IPL Fantasy Rules
INSERT INTO scoring_rules (rule_code, category, description, points) VALUES
('RUN', 'BATTING', 'Each run scored', 1.00),
('BOUNDARY_FOUR', 'BATTING', 'Boundary bonus (4 runs)', 1.00),
('BOUNDARY_SIX', 'BATTING', 'Six bonus (6 runs)', 2.00),
('THIRTY_RUNS_BONUS', 'BATTING', '30 runs milestone bonus', 4.00),
('HALF_CENTURY_BONUS', 'BATTING', 'Half-century (50 runs) milestone bonus', 8.00),
('CENTURY_BONUS', 'BATTING', 'Century (100 runs) milestone bonus', 16.00),
('DUCK_PENALTY', 'BATTING', 'Dismissal for a duck (Batter, AR, WK)', -2.00),
('SR_ABOVE_170', 'BATTING', 'Strike rate above 170 (min 10 balls)', 6.00),
('SR_150_TO_170', 'BATTING', 'Strike rate 150 to 170 (min 10 balls)', 4.00),
('SR_130_TO_149', 'BATTING', 'Strike rate 130 to 149.9 (min 10 balls)', 2.00),
('SR_60_TO_70', 'BATTING', 'Strike rate 60 to 70 penalty (min 10 balls)', -2.00),
('SR_50_TO_59', 'BATTING', 'Strike rate 50 to 59.9 penalty (min 10 balls)', -4.00),
('SR_BELOW_50', 'BATTING', 'Strike rate below 50 penalty (min 10 balls)', -6.00),
('WICKET', 'BOWLING', 'Each wicket (excluding run out)', 25.00),
('LBW_BOWLED_BONUS', 'BOWLING', 'LBW or Bowled dismissal bonus', 8.00),
('THREE_WICKET_BONUS', 'BOWLING', '3-wicket haul bonus', 4.00),
('FOUR_WICKET_BONUS', 'BOWLING', '4-wicket haul bonus', 8.00),
('FIVE_WICKET_BONUS', 'BOWLING', '5-wicket haul bonus', 16.00),
('MAIDEN_OVER', 'BOWLING', 'Maiden over bowled', 12.00),
('ECONOMY_BELOW_5', 'BOWLING', 'Economy rate below 5.0 (min 2 overs)', 6.00),
('ECONOMY_5_TO_6', 'BOWLING', 'Economy rate 5.0 to 5.99 (min 2 overs)', 4.00),
('ECONOMY_6_TO_7', 'BOWLING', 'Economy rate 6.0 to 7.0 (min 2 overs)', 2.00),
('ECONOMY_10_TO_11', 'BOWLING', 'Economy rate 10.0 to 11.0 penalty (min 2 overs)', -2.00),
('ECONOMY_11_TO_12', 'BOWLING', 'Economy rate 11.1 to 12.0 penalty (min 2 overs)', -4.00),
('ECONOMY_ABOVE_12', 'BOWLING', 'Economy rate above 12.0 penalty (min 2 overs)', -6.00),
('CATCH', 'FIELDING', 'Each catch taken', 8.00),
('THREE_CATCH_BONUS', 'FIELDING', '3-catch milestone bonus', 4.00),
('STUMPING', 'FIELDING', 'Stumping dismissal', 12.00),
('RUN_OUT', 'FIELDING', 'Run-out dismissal', 12.00)
ON CONFLICT (rule_code) DO NOTHING;

-- 2. IPL MATCHES TABLE
CREATE TABLE IF NOT EXISTS ipl_matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_number INT NOT NULL,
    season VARCHAR(10) NOT NULL DEFAULT '2025',
    team1 VARCHAR(50) NOT NULL,
    team2 VARCHAR(50) NOT NULL,
    venue VARCHAR(100),
    match_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'UPCOMING', -- UPCOMING, LIVE, COMPLETED
    result_summary VARCHAR(255),
    is_points_calculated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_match_number_season UNIQUE (match_number, season)
);

CREATE INDEX IF NOT EXISTS idx_matches_season ON ipl_matches(season);
CREATE INDEX IF NOT EXISTS idx_matches_status ON ipl_matches(status);

-- 3. MATCH PLAYER PERFORMANCES (Actual scorecard entries)
CREATE TABLE IF NOT EXISTS match_player_performances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID NOT NULL REFERENCES ipl_matches(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    runs_scored INT NOT NULL DEFAULT 0,
    balls_faced INT NOT NULL DEFAULT 0,
    fours INT NOT NULL DEFAULT 0,
    sixes INT NOT NULL DEFAULT 0,
    is_out BOOLEAN NOT NULL DEFAULT FALSE,
    duck BOOLEAN NOT NULL DEFAULT FALSE,
    strike_rate NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    overs_bowled NUMERIC(4, 1) NOT NULL DEFAULT 0.0,
    maidens INT NOT NULL DEFAULT 0,
    runs_conceded INT NOT NULL DEFAULT 0,
    wickets INT NOT NULL DEFAULT 0,
    lbw_bowled_count INT NOT NULL DEFAULT 0,
    economy_rate NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    catches INT NOT NULL DEFAULT 0,
    stumpings INT NOT NULL DEFAULT 0,
    run_outs INT NOT NULL DEFAULT 0,
    base_fantasy_points NUMERIC(8, 2) NOT NULL DEFAULT 0.00,
    breakdown_json TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_match_player UNIQUE (match_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_perf_match ON match_player_performances(match_id);
CREATE INDEX IF NOT EXISTS idx_perf_player ON match_player_performances(player_id);

-- 4. FRANCHISE MATCH POINTS (Points allocated to league franchises per match)
CREATE TABLE IF NOT EXISTS franchise_match_points (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    franchise_id UUID NOT NULL REFERENCES franchises(id) ON DELETE CASCADE,
    match_id UUID NOT NULL REFERENCES ipl_matches(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    base_points NUMERIC(8, 2) NOT NULL,
    multiplier NUMERIC(3, 1) NOT NULL DEFAULT 1.0, -- 1.0, 1.5, 2.0
    total_points NUMERIC(8, 2) NOT NULL,
    is_captain BOOLEAN NOT NULL DEFAULT FALSE,
    is_vice_captain BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_match_player UNIQUE (league_id, match_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_fmp_league ON franchise_match_points(league_id);
CREATE INDEX IF NOT EXISTS idx_fmp_franchise ON franchise_match_points(franchise_id);
CREATE INDEX IF NOT EXISTS idx_fmp_match ON franchise_match_points(match_id);

-- Seed Initial 2025 IPL Schedule
INSERT INTO ipl_matches (match_number, season, team1, team2, venue, match_date, status, result_summary)
VALUES
(1, '2025', 'CSK', 'RCB', 'M. A. Chidambaram Stadium, Chennai', CURRENT_TIMESTAMP - INTERVAL '1 day', 'UPCOMING', NULL),
(2, '2025', 'MI', 'KKR', 'Wankhede Stadium, Mumbai', CURRENT_TIMESTAMP + INTERVAL '1 day', 'UPCOMING', NULL),
(3, '2025', 'GT', 'RR', 'Narendra Modi Stadium, Ahmedabad', CURRENT_TIMESTAMP + INTERVAL '2 days', 'UPCOMING', NULL),
(4, '2025', 'SRH', 'LSG', 'Rajiv Gandhi International Stadium, Hyderabad', CURRENT_TIMESTAMP + INTERVAL '3 days', 'UPCOMING', NULL),
(5, '2025', 'DC', 'PBKS', 'Arun Jaitley Stadium, Delhi', CURRENT_TIMESTAMP + INTERVAL '4 days', 'UPCOMING', NULL)
ON CONFLICT (match_number, season) DO NOTHING;
