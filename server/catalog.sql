CREATE TABLE IF NOT EXISTS catalog (
  kind TEXT NOT NULL CHECK (kind IN ('stations','roads','notices','pedestrian','businesses')),
  id TEXT NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  PRIMARY KEY (kind, id)
);
