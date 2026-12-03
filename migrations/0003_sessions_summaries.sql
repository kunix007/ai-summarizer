ALTER TABLE shipsite_sessions ADD COLUMN name TEXT;
ALTER TABLE shipsite_sessions ADD COLUMN status TEXT;
ALTER TABLE shipsite_sessions ADD COLUMN period_start TEXT;
ALTER TABLE shipsite_sessions ADD COLUMN period_end TEXT;
ALTER TABLE shipsite_sessions ADD COLUMN provider_customer TEXT;

ALTER TABLE shipsite_summaries ADD COLUMN word_count INTEGER;
ALTER TABLE shipsite_summaries ADD COLUMN idempotency_key TEXT;
