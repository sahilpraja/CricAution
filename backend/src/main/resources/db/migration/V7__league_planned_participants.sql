-- ============================================================================
-- DOSTI PREMIER LEAGUE (DPL) - V7 LEAGUE PARTICIPANTS & CUSTOM LIMITS SCHEMA
-- ============================================================================

ALTER TABLE leagues ADD COLUMN IF NOT EXISTS planned_participants INT DEFAULT 4;
