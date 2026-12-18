# Trade Playbook — project index

Update alongside every feature or schema change.

## Site routes

| Route | Purpose |
| --- | --- |
| /#strategies | Searchable strategy library |
| /#strategies/:id | Strategy detail and linked reference |
| /#checklist | Daily preparation checklist |
| /#scenarios | Market condition reference and related strategy links |

## API

| Method / route | Implementation |
| --- | --- |
| GET /api/health | API and database availability |
| GET /api/strategies?q=&category= | Indexed catalog search |
| GET /api/scenarios | Scenario catalog |
| GET /api/checklist | Checklist definitions |

## Source map

| Location | Role |
| --- | --- |
| src/main.jsx | React application, navigation, views, local checklist progress |
| src/styles.css | Responsive styling |
| shared/catalog.js | Canonical strategy, scenario, and checklist definitions |
| shared/search.js | Bundled-catalog query implementation |
| server/app.js | API and production static serving |
| server/database.js | PostgreSQL connectivity and parameterized search |
| server/index.js | Server entry point |
| db/001_catalog.sql | Catalog table and indexes |
| scripts/migrate.js | Idempotent migration and seed |
| tests/catalog.test.js | Catalog consistency, search and API smoke tests |

## PostgreSQL indexes

- strategies_pkey: unique strategy ID.
- strategies_search_idx: GIN pg_trgm index on generated lower-case search_text.
- strategies_category_order_idx: category and display order.

## Content index

| ID | Research section |
| --- | --- |
| five-minute-or | 3.1 |
| 15-5-1 | 3.2 |
| prior-day | 3.3 |
| box | 3.4 |
| order-block | 3.5–3.6 |
| first-pullback | 3.7 |
| vwap | 3.8 |
| reclaim | 3.9 |
| one-hour | 3.10 |
| daily-swing | 3.11 |
| reversal | 3.12 |
| opening-print | 3.13 |
| three-bar | 3.14 |
| fvg | 3.15 |
| mean-reversion | 3.16 |
| gap-fill | 3.17 |

Source research: jdub-trades-context.md and jdub-trades-strategies.pdf (supplied project references, not copied to the public repository).
