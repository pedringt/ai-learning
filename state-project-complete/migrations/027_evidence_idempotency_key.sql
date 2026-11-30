-- #731 / DEC-036 (Paige, Nov 30): duplicate-safe Evidence submission. The browser sends a key with each Add
-- Evidence submission; resubmitting the same note (for example after a client timeout) sends the same key, and
-- the API returns the Evidence already stored under it instead of inserting a second row.
-- NULL for every existing row and for callers that send no key; NULLs never collide in a unique index on SQLite
-- or Postgres, so keyless submissions behave exactly as before.
ALTER TABLE evidence ADD COLUMN idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_evidence_project_idempotency_key
ON evidence(project_id, idempotency_key);
