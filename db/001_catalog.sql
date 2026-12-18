CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE TABLE IF NOT EXISTS strategies (
  id text PRIMARY KEY,
  sort_order integer NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  timeframe text NOT NULL,
  summary text NOT NULL,
  setup text NOT NULL,
  trigger text NOT NULL,
  invalidation text NOT NULL,
  target text NOT NULL,
  source text NOT NULL,
  section text NOT NULL,
  caveat text NOT NULL DEFAULT '',
  search_text text GENERATED ALWAYS AS (
    lower(title || ' ' || category || ' ' || timeframe || ' ' || summary || ' ' || setup || ' ' || trigger || ' ' || invalidation || ' ' || target || ' ' || caveat)
  ) STORED
);
CREATE INDEX IF NOT EXISTS strategies_search_idx ON strategies USING gin (search_text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS strategies_category_order_idx ON strategies (category, sort_order);
