-- The event record moves to the measurement contract's shape: browser rows
-- carry id "evt_" + 16 lowercase hex (the Worker's own payment rows "evs_"),
-- and every row carries the page path, the Worker's occurred_at and the visit
-- sid the page sent (empty here; this site measures in the aggregate mode).
CREATE TABLE shipsite_events_contract (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);

INSERT INTO shipsite_events_contract (id, name, path, props, occurred_at, sid)
SELECT
  CASE
    WHEN name IN ('purchase', 'refund', 'checkout_started', 'checkout_completed', 'webhook')
      THEN 'evs_' || lower(hex(randomblob(8)))
    ELSE 'evt_' || lower(hex(randomblob(8)))
  END,
  name,
  NULL,
  props,
  created_at,
  NULL
FROM shipsite_events;

DROP TABLE shipsite_events;
ALTER TABLE shipsite_events_contract RENAME TO shipsite_events;

CREATE INDEX shipsite_events_occurred_idx ON shipsite_events (occurred_at);
CREATE INDEX shipsite_events_sid_idx ON shipsite_events (sid);
