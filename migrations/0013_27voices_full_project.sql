ALTER TABLE voices27_applications ADD COLUMN age INTEGER;
ALTER TABLE voices27_applications ADD COLUMN choral_experience TEXT;
ALTER TABLE voices27_applications ADD COLUMN musical_info TEXT;
ALTER TABLE voices27_applications ADD COLUMN confirmation_nationality_residence INTEGER NOT NULL DEFAULT 0;
ALTER TABLE voices27_applications ADD COLUMN confirmation_rehearsal INTEGER NOT NULL DEFAULT 0;
ALTER TABLE voices27_applications ADD COLUMN confirmation_ceremony INTEGER NOT NULL DEFAULT 0;
ALTER TABLE voices27_applications ADD COLUMN confirmation_repertoire INTEGER NOT NULL DEFAULT 0;
ALTER TABLE voices27_applications ADD COLUMN confirmation_selection INTEGER NOT NULL DEFAULT 0;
ALTER TABLE voices27_applications ADD COLUMN confirmation_privacy INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS voices27_settings (
  key TEXT PRIMARY KEY,
  value_en TEXT NOT NULL,
  value_pt TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO voices27_settings(key,value_en,value_pt) VALUES
('application_deadline','To be confirmed','A confirmar'),
('rehearsal','8 December 2026 · 19:00–21:30 · Torre d’Águilha Auditorium','8 de dezembro de 2026 · 19h00–21h30 · Auditório da Torre d’Águilha'),
('ceremony','9 December 2026 · 16:45–21:00 · Cascais','9 de dezembro de 2026 · 16h45–21h00 · Cascais'),
('repertoire','Grândola, Vila Morena · Imagine · Ode to Joy','Grândola, Vila Morena · Imagine · Hino à Alegria'),
('contact_email','info@voxlaci.com','info@voxlaci.com'),
('contact_whatsapp','+351 925 075 186','+351 925 075 186');

CREATE TABLE IF NOT EXISTS voices27_email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  delivery_status TEXT NOT NULL,
  provider_id TEXT,
  error TEXT,
  sent_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(application_id) REFERENCES voices27_applications(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_voices27_email_application ON voices27_email_log(application_id);

