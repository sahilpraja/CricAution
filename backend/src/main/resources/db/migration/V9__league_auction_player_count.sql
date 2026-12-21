-- Add optional auction player pool limit per league (NULL = all active players)
ALTER TABLE leagues ADD COLUMN IF NOT EXISTS auction_player_count INT;
