-- D1 schema for the self-hosted forms (spec appendix A.6, with metadata columns).
-- Create the database, then apply:
--   npx wrangler d1 execute ialabs-forms --file=db/schema.sql --remote
-- Waiver and registration rows are the permanent record (§16 T1): export at least
-- quarterly. newsletter/enroll are accepted today for future S-01/R-01 wiring.
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form TEXT NOT NULL CHECK (form IN (
    'registration', 'waiver', 'resources', 'newsletter', 'enroll'
  )),
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip_hash TEXT NOT NULL,
  user_agent TEXT,
  synced_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_submissions_form_created
  ON submissions (form, created_at);

CREATE INDEX IF NOT EXISTS idx_submissions_form_ip_created
  ON submissions (form, ip_hash, created_at);

-- Live site settings editable from the hidden developer panel.
-- The API also creates this table on first write, so a manual migration is optional.
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO site_settings (key, value) VALUES ('button_style', 'focus-marks');

