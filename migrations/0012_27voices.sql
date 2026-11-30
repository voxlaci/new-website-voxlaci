CREATE TABLE IF NOT EXISTS voices27_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  nationality TEXT NOT NULL,
  full_name TEXT NOT NULL,
  artistic_name TEXT,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  city TEXT NOT NULL,
  voice_type TEXT NOT NULL,
  choir TEXT,
  languages TEXT,
  biography TEXT NOT NULL,
  motivation TEXT NOT NULL,
  video_url TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'received',
  selected INTEGER NOT NULL DEFAULT 0,
  admin_note TEXT,
  candidate_email_status TEXT NOT NULL DEFAULT 'pending',
  internal_email_status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_voices27_nationality ON voices27_applications(nationality);
CREATE INDEX IF NOT EXISTS idx_voices27_status ON voices27_applications(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_voices27_one_selected_per_country ON voices27_applications(nationality) WHERE selected = 1;

