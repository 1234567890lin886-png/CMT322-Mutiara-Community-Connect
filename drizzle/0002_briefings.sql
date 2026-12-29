ALTER TABLE events ADD COLUMN details TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(details));
--> statement-breakpoint
ALTER TABLE event_registrations ADD COLUMN profile TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(profile));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_messages (
  id INTEGER PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  event_id TEXT NOT NULL REFERENCES events(id),
  kind TEXT NOT NULL,
  created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS event_inbox ON event_messages(user_id,id);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS event_booked AFTER INSERT ON event_registrations BEGIN
  INSERT INTO event_messages(user_id,event_id,kind)
  SELECT NEW.user_id, NEW.event_id, CASE WHEN
    (SELECT COUNT(*) FROM event_registrations WHERE event_id=NEW.event_id) <= capacity
    THEN 'confirmed' ELSE 'waiting' END FROM events WHERE id=NEW.event_id;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS event_cancelled AFTER DELETE ON event_registrations BEGIN
  INSERT INTO event_messages(user_id,event_id,kind) VALUES(OLD.user_id,OLD.event_id,'cancelled');
  -- Only a deletion inside the confirmed group can promote the new last seat.
  INSERT INTO event_messages(user_id,event_id,kind)
  SELECT user_id,event_id,'promoted' FROM event_registrations
  WHERE event_id=OLD.event_id AND id>OLD.id AND id IN (
    SELECT id FROM event_registrations WHERE event_id=OLD.event_id ORDER BY id
    LIMIT 1 OFFSET (SELECT capacity-1 FROM events WHERE id=OLD.event_id)
  );
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS event_expanded AFTER UPDATE OF capacity ON events WHEN NEW.capacity>OLD.capacity BEGIN
  INSERT INTO event_messages(user_id,event_id,kind)
  SELECT user_id,event_id,'promoted' FROM event_registrations WHERE event_id=NEW.id
  ORDER BY id LIMIT NEW.capacity-OLD.capacity OFFSET OLD.capacity;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS event_changed AFTER UPDATE ON events WHEN NEW.announcement<>OLD.announcement
  OR NEW.location<>OLD.location OR NEW.starts_at<>OLD.starts_at OR NEW.ends_at<>OLD.ends_at
  OR NEW.speaker<>OLD.speaker OR NEW.station<>OLD.station
  OR NEW.agenda<>OLD.agenda OR NEW.title<>OLD.title OR NEW.details<>OLD.details BEGIN
  INSERT INTO event_messages(user_id,event_id,kind)
  SELECT user_id,event_id,'changed' FROM event_registrations WHERE event_id=NEW.id;
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS event_attended AFTER UPDATE OF checked_in_at ON event_registrations
  WHEN OLD.checked_in_at IS NULL AND NEW.checked_in_at IS NOT NULL BEGIN
  INSERT INTO event_messages(user_id,event_id,kind) VALUES(NEW.user_id,NEW.event_id,'checked');
END;
