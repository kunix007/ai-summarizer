CREATE TABLE IF NOT EXISTS shipsite_contact_messages_v2 (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- The first-generation table lives under the name shipsite_contact on the
-- databases this site uses (columns: id, email, message, page_url, created_at).
INSERT INTO shipsite_contact_messages_v2 (id, path, payload, created_at)
SELECT
  'msg_' || lower(hex(randomblob(8))),
  COALESCE(page_url, '/contact/'),
  json_object('name', '', 'email', email, 'message', message),
  created_at
FROM shipsite_contact
WHERE EXISTS (SELECT 1 FROM pragma_table_info('shipsite_contact') WHERE name = 'email');

DROP TABLE IF EXISTS shipsite_contact_messages;
DROP TABLE IF EXISTS shipsite_contact;

ALTER TABLE shipsite_contact_messages_v2 RENAME TO shipsite_contact_messages;
