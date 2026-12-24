CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT REFERENCES users(id),
  example INTEGER NOT NULL DEFAULT 0 CHECK (example IN (0,1)),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  updated_by TEXT REFERENCES users(id),
  data TEXT NOT NULL CHECK (json_valid(data) AND json_extract(data, '$.id') = id),
  CHECK ((owner_id IS NULL) = (example = 1))
);

CREATE INDEX IF NOT EXISTS tickets_by_owner ON tickets(owner_id);
CREATE INDEX IF NOT EXISTS tickets_by_visibility ON tickets(example);
