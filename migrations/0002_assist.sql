-- Runs that used "Assist" in a boss fight get a small badge on the leaderboard.
ALTER TABLE runs ADD COLUMN assist INTEGER NOT NULL DEFAULT 0;
