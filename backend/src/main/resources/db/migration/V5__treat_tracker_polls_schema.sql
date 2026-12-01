-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - TREAT TRACKER & POLLS SCHEMA (V5)
-- ============================================================================

CREATE TABLE IF NOT EXISTS treat_venues (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description VARCHAR(255) NOT NULL,
    icon VARCHAR(30) NOT NULL DEFAULT 'Utensils',
    estimated_cost_tier VARCHAR(20) NOT NULL DEFAULT 'HIGH',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO treat_venues (name, category, description, icon, estimated_cost_tier) VALUES
('Barbeque Nation Grand Buffet', 'BUFFET', 'Unlimited live grills, main course spread & desserts for the 3 winners!', 'Flame', 'HIGH'),
('Royal Biryani Feast', 'BIRYANI', 'Authentic dum biryanis, kebabs, haleem and royal desserts.', 'UtensilsCrossed', 'MEDIUM'),
('Championship Sports Bar & Grill', 'LOUNGE', 'Craft beverages, loaded nachos, wings & live cricket screening.', 'Beer', 'HIGH'),
('Wood-Fired Pizza & Burger Night', 'CASUAL', 'Gourmet artisanal sourdough pizzas, burgers & shakes feast.', 'Pizza', 'MEDIUM')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS treat_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id UUID NOT NULL REFERENCES treat_venues(id) ON DELETE CASCADE,
    voted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_league_user_vote UNIQUE (league_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_treat_votes_league ON treat_votes(league_id);
