DROP TABLE entry_details;
--> statement-breakpoint
DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  finished_on TEXT,
  hours_seconds INTEGER,
  platform TEXT,
  rating INTEGER,
  genre TEXT,
  developer TEXT,
  release_on TEXT,
  replay_number INTEGER,
  platinum_total INTEGER,
  cover_key TEXT,
  cover_blob_key TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
