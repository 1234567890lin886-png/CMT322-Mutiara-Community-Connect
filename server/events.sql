-- Event time fields are local Penang wall time (MYT), formatted YYYY-MM-DDTHH:mm.
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  agenda TEXT NOT NULL,
  announcement TEXT NOT NULL DEFAULT '',
  station TEXT NOT NULL DEFAULT '',
  speaker TEXT NOT NULL DEFAULT '',
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 5000),
  CHECK (ends_at > starts_at)
);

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
CREATE INDEX IF NOT EXISTS event_queue ON event_registrations(event_id, id);

CREATE TABLE IF NOT EXISTS event_tasks (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id),
  title TEXT NOT NULL,
  owner TEXT NOT NULL,
  due TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('todo','doing','done'))
);

CREATE TABLE IF NOT EXISTS event_feedback (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, user_id)
);
CREATE INDEX IF NOT EXISTS event_feedback_by_event ON event_feedback(event_id);
