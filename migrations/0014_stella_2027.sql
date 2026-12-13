CREATE TABLE IF NOT EXISTS stella_2027_applications (
  id TEXT PRIMARY KEY,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'Application received',
  payload TEXT NOT NULL,
  management TEXT NOT NULL DEFAULT '{}',
  applicant_notified INTEGER NOT NULL DEFAULT 0,
  team_notified INTEGER NOT NULL DEFAULT 0
);
