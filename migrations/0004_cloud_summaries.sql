CREATE TABLE IF NOT EXISTS cloud_summaries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  body_hash TEXT NOT NULL,
  source_text TEXT,
  summary_text TEXT,
  length TEXT NOT NULL,
  shape TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  plan_code TEXT NOT NULL,
  status TEXT NOT NULL,
  retain_until TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_cloud_summaries_user_created ON cloud_summaries(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_cloud_summaries_retain ON cloud_summaries(retain_until);
