CREATE TABLE IF NOT EXISTS shipsite_contact_messages_v2 (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- The first-generation table lives under the name shipsite_contact on the
-- databases this site uses (columns: id, email, message, page_url, created_at).
-- On a database that never had it (a fresh apply) the table is created empty so
-- the copy below parses and runs, and copies nothing.
CREATE TABLE IF NOT EXISTS shipsite_contact (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  page_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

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
