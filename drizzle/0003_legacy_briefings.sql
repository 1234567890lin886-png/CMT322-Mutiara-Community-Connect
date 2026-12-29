-- Early databases were created without event_feedback or a speaker column.
-- Speaker edits now live in details. Do not rebuild events or touch ticket IDs.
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
--> statement-breakpoint
DROP TRIGGER IF EXISTS event_changed;
--> statement-breakpoint
CREATE TRIGGER event_changed AFTER UPDATE ON events WHEN NEW.announcement<>OLD.announcement
  OR NEW.location<>OLD.location OR NEW.starts_at<>OLD.starts_at OR NEW.ends_at<>OLD.ends_at
  OR NEW.station<>OLD.station OR NEW.agenda<>OLD.agenda
  OR NEW.title<>OLD.title OR NEW.details<>OLD.details BEGIN
  INSERT INTO event_messages(user_id,event_id,kind)
  SELECT user_id,event_id,'changed' FROM event_registrations WHERE event_id=NEW.id;
END;
