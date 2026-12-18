CREATE TABLE IF NOT EXISTS strategies (
  id TEXT PRIMARY KEY NOT NULL,
  sort_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  summary TEXT NOT NULL,
  setup TEXT NOT NULL,
  trigger TEXT NOT NULL,
  invalidation TEXT NOT NULL,
  target TEXT NOT NULL,
  source TEXT NOT NULL,
  section TEXT NOT NULL,
  caveat TEXT NOT NULL DEFAULT '',
  search_text TEXT GENERATED ALWAYS AS (
    lower(title || ' ' || category || ' ' || timeframe || ' ' || summary || ' ' || setup || ' ' || trigger || ' ' || invalidation || ' ' || target || ' ' || caveat)
  ) STORED
) STRICT;
CREATE INDEX IF NOT EXISTS strategies_category_order_idx ON strategies (category, sort_order);
CREATE INDEX IF NOT EXISTS strategies_order_idx ON strategies (sort_order);

-- An external-content FTS5 index preserves substring search semantics for
-- terms of at least three characters. Triggers keep it synchronized.
CREATE VIRTUAL TABLE IF NOT EXISTS strategies_search USING fts5(
  search_text, content='strategies', content_rowid='rowid', tokenize='trigram'
);
CREATE TRIGGER IF NOT EXISTS strategies_search_insert AFTER INSERT ON strategies BEGIN
  INSERT INTO strategies_search(rowid, search_text) VALUES (new.rowid, new.search_text);
END;
CREATE TRIGGER IF NOT EXISTS strategies_search_delete AFTER DELETE ON strategies BEGIN
  INSERT INTO strategies_search(strategies_search, rowid, search_text) VALUES ('delete', old.rowid, old.search_text);
END;
CREATE TRIGGER IF NOT EXISTS strategies_search_update AFTER UPDATE ON strategies BEGIN
  INSERT INTO strategies_search(strategies_search, rowid, search_text) VALUES ('delete', old.rowid, old.search_text);
  INSERT INTO strategies_search(rowid, search_text) VALUES (new.rowid, new.search_text);
END;
