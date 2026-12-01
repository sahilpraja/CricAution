-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - SQUAD & CAPTAIN SCHEMA (V3)
-- ============================================================================

CREATE TABLE IF NOT EXISTS captain_nominations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    franchise_id UUID NOT NULL REFERENCES franchises(id) ON DELETE CASCADE,
    captain_player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    vice_captain_player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    nominated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_franchise_captain UNIQUE (franchise_id),
    CONSTRAINT chk_diff_captain_vc CHECK (captain_player_id <> vice_captain_player_id)
);

CREATE INDEX IF NOT EXISTS idx_captain_franchise ON captain_nominations(franchise_id);
