CREATE TABLE IF NOT EXISTS alleys (id TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL, touched INTEGER NOT NULL, clinic TEXT, clinicby TEXT);
-- One row per thing in an alley. A change writes a new row, so a phone only asks for rows after the last one it saw.
CREATE TABLE IF NOT EXISTS items (seq INTEGER PRIMARY KEY AUTOINCREMENT, alley TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, ref TEXT, n INTEGER, owner TEXT NOT NULL, body TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS items_after ON items (alley, seq);
CREATE UNIQUE INDEX IF NOT EXISTS items_key ON items (alley, kind, key);
CREATE TABLE IF NOT EXISTS photos (alley TEXT NOT NULL, key TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (alley, key));
