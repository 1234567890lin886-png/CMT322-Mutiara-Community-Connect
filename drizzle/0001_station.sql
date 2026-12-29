ALTER TABLE events ADD COLUMN station TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE events SET station = id WHERE id IN ('komtar','usm','bayan-baru');
