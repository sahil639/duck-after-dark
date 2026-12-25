-- One row per attempt. It becomes a score when it gets a name.
CREATE TABLE runs (
  id TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL,
  name TEXT,
  time_ms INTEGER,
  batteries INTEGER,
  quacks INTEGER,
  saved_at INTEGER
);
CREATE INDEX fastest ON runs (time_ms, saved_at) WHERE name IS NOT NULL;
CREATE INDEX unfinished ON runs (started_at) WHERE name IS NULL;
