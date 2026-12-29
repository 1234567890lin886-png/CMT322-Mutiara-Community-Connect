CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  role TEXT NOT NULL CHECK(role IN ('citizen','reviewer','admin')),
  salt TEXT NOT NULL, iterations INTEGER NOT NULL, digest TEXT NOT NULL,
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS sessions_last_seen ON sessions(last_seen);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS setup(name TEXT PRIMARY KEY);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS catalog (
  kind TEXT NOT NULL CHECK (kind IN ('stations','roads','notices','pedestrian','businesses')),
  id TEXT NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  PRIMARY KEY (kind, id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT REFERENCES users(id),
  example INTEGER NOT NULL DEFAULT 0 CHECK (example IN (0,1)),
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  updated_by TEXT REFERENCES users(id),
  data TEXT NOT NULL CHECK (json_valid(data) AND json_extract(data, '$.id') = id),
  CHECK ((owner_id IS NULL) = (example = 1))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tickets_by_owner ON tickets(owner_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tickets_by_visibility ON tickets(example);
--> statement-breakpoint
-- Event time fields are local Penang wall time (MYT), formatted YYYY-MM-DDTHH:mm.
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  agenda TEXT NOT NULL,
  announcement TEXT NOT NULL DEFAULT '',
  speaker TEXT NOT NULL DEFAULT '',
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 5000),
  CHECK (ends_at > starts_at)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL REFERENCES events(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  registered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  checked_in_at TEXT,
  checked_in_by TEXT REFERENCES users(id),
  UNIQUE(event_id, user_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS event_queue ON event_registrations(event_id, id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_tasks (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id),
  title TEXT NOT NULL,
  owner TEXT NOT NULL,
  due TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('todo','doing','done'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_feedback (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, user_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS event_feedback_by_event ON event_feedback(event_id);
