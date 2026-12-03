CREATE TABLE IF NOT EXISTS shipsite_contact_messages_v2 (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);

INSERT INTO shipsite_contact_messages_v2 (id, path, payload, created_at)
SELECT
  'msg_' || lower(hex(randomblob(8))),
  page_url,
  json_object('email', email, 'message', message),
  created_at
FROM shipsite_contact_messages
WHERE EXISTS (SELECT 1 FROM pragma_table_info('shipsite_contact_messages') WHERE name = 'email');

DROP TABLE shipsite_contact_messages;

ALTER TABLE shipsite_contact_messages_v2 RENAME TO shipsite_contact_messages;
