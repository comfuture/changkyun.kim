CREATE TABLE IF NOT EXISTS activitypub_relays (
  actor_id TEXT PRIMARY KEY,
  follow_id TEXT NOT NULL UNIQUE,
  requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  follow_http INTEGER,
  status TEXT NOT NULL DEFAULT 'pending',
  decision_id TEXT,
  signer_key TEXT,
  decided_at TEXT,
  last_announcement TEXT,
  last_http INTEGER,
  last_attempt_at TEXT
);

CREATE TABLE IF NOT EXISTS indexnow_state (
  host TEXT PRIMARY KEY,
  revisions TEXT,
  lease TEXT,
  retry_at INTEGER NOT NULL DEFAULT 0,
  last_urls TEXT,
  last_http INTEGER,
  attempted_at TEXT
);
