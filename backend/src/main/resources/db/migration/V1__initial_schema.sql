-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - BASELINE DATABASE SCHEMA (V1)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(255),
    role VARCHAR(20) NOT NULL DEFAULT 'ROLE_USER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. LEAGUES (strictly 4 members per league)
CREATE TABLE IF NOT EXISTS leagues (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    invitation_code VARCHAR(16) NOT NULL UNIQUE,
    season VARCHAR(10) NOT NULL DEFAULT '2025',
    max_teams INT NOT NULL DEFAULT 4,
    purse_amount_cr NUMERIC(6, 2) NOT NULL DEFAULT 100.00,
    min_squad_size INT NOT NULL DEFAULT 18,
    max_squad_size INT NOT NULL DEFAULT 25,
    auction_timer_seconds INT NOT NULL DEFAULT 20,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, AUCTION_ACTIVE, AUCTION_COMPLETED, IN_SEASON, COMPLETED
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_leagues_code ON leagues(invitation_code);

-- 3. LEAGUE MEMBERS (max 4 per league, enforced by application and DB constraint)
CREATE TABLE IF NOT EXISTS league_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_admin BOOLEAN NOT NULL DEFAULT TRUE, -- All 4 members hold equal administrative permissions
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_user UNIQUE (league_id, user_id)
);

-- 4. FRANCHISES (one custom franchise per member)
CREATE TABLE IF NOT EXISTS franchises (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    short_code VARCHAR(10) NOT NULL,
    logo_url VARCHAR(255),
    total_budget_cr NUMERIC(6, 2) NOT NULL DEFAULT 100.00,
    remaining_purse_cr NUMERIC(6, 2) NOT NULL DEFAULT 100.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_franchise_name UNIQUE (league_id, name),
    CONSTRAINT uq_league_user_franchise UNIQUE (league_id, user_id)
);

-- 5. PLAYERS CATALOGUE
CREATE TABLE IF NOT EXISTS players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_api_id VARCHAR(100) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    image_url VARCHAR(255),
    country VARCHAR(60) NOT NULL,
    batting_style VARCHAR(50),
    bowling_style VARCHAR(50),
    player_role VARCHAR(30) NOT NULL, -- BATTER, BOWLER, ALL_ROUNDER, WICKET_KEEPER
    ipl_team VARCHAR(50),
    is_overseas BOOLEAN NOT NULL DEFAULT FALSE,
    base_price_cr NUMERIC(6, 2) NOT NULL DEFAULT 0.20,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_players_role ON players(player_role);
CREATE INDEX IF NOT EXISTS idx_players_team ON players(ipl_team);
CREATE INDEX IF NOT EXISTS idx_players_name ON players(full_name);
