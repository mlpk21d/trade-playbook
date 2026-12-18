# Trade Playbook — project index

Update alongside every feature or schema change.

## Site routes

Top navigation order: Market Scenarios → Daily Checklist → Strategy Library.

| Route | Purpose |
| --- | --- |
| /#strategies | Searchable strategy library |
| /#strategies/:id | Strategy detail, bullish/bearish schematic chart and linked reference |
| /#checklist | Daily preparation checklist |
| / and /#scenarios | Default Market Scenarios → Strategy Finder |
| /#scenarios/reference | Existing market scenario reference and related strategy links |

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
| src/main.jsx | React application, horizontal top navigation, views, local checklist progress and finder state |
| src/StrategyChart.jsx | Annotated responsive chart and bullish/bearish direction control |
| shared/strategy-charts.js | Schematic price paths, levels, zones, candles, indicators and annotation labels keyed by strategy ID |
| src/StrategyFinder.jsx | Compact four-select form, news checkbox, live strategy preference and linked setup |
| shared/routes.js | Default route and deep-link parsing |
| shared/strategy-finder.js | Manual inputs and deterministic scenario-to-strategy study rules |
| src/styles.css | Responsive dark theme, top navigation and chart styling |
| shared/catalog.js | Canonical strategy, scenario, and checklist definitions |
| shared/search.js | Bundled-catalog query implementation |
| server/app.js | API and production static serving |
| server/database.js | SQLite connection, transactional migration and parameterized FTS5 search |
| server/index.js | Web server entry point |
| electron/main.js | Desktop window, native menu, app lifecycle, secure custom scheme and navigation |
| electron/runtime.js | User-data SQLite and authenticated private loopback API transport |
| electron/assets/icon.png, icon.ico | Desktop application and Windows installer icons |
| forge.config.js | Electron Forge packaging configuration and Windows Squirrel maker |
| tests/desktop.test.js | Desktop persistence, local transport, scheme and navigation security tests |
| db/001_catalog.sql | Catalog table and indexes |
| scripts/migrate.js | Idempotent migration and seed |
| tests/catalog.test.js | Catalog consistency, SQLite persistence, migrations, indexed search, triggers and API smoke tests |
| tests/strategy-finder.test.js | Route defaults, selector shape, setup mapping, VWAP/news handling and catalog references |
| tests/strategy-charts.test.js | Chart coverage, price geometry, mirrored levels, OHLC and labels |

## Strategy Finder rule index

The finder is the default route. The compact selector uses opening location, higher-timeframe trend, VWAP, current price action, and a news checkbox. Results update immediately, with potential strategy, directional preference, opening-range preference and execution requirements. It preserves form state while navigating within the SPA, never reads live prices, and does not persist observations. Results link to canonical strategy IDs. No new database schema or indexes are needed.

## Desktop runtime index

- Default window: 950 × 900 pixels; resizable down to 640 × 530.
- Stable renderer origin: trade-playbook://app/ (same hash routes and API paths as the web app).
- Local Express server binds an automatically allocated loopback port, requires a private per-launch token, and is not directly exposed to the renderer.
- Desktop database: Electron userData/data/trade-playbook.sqlite; migrations and catalog indexes are shared with the web app. Desktop checklist storage is separate from the web browser.
- Scripts: electron:dev (build + launch), electron:package (native executable bundle), electron:build (Windows x64 Squirrel installer).
- Packaging excludes local database files and environment files. Native Windows build and signing are distinct steps.

## SQLite storage and indexes

- Default file: data/trade-playbook.sqlite; configurable via SQLITE_PATH. The database and its sidecars are Git-ignored.
- Primary key: unique strategy ID.
- strategies_search: FTS5 trigram index on generated lower-case search_text; maintained by insert, update and delete triggers. Short search terms use literal substring matching.
- strategies_category_order_idx: category and display order.
- strategies_order_idx: display order.
- Startup and db:migrate create and seed the catalog transactionally; no external server or credentials.

## Chart example index

Every canonical strategy below has a schematic with a bullish and bearish view. All chart coordinates are synthetic relative-price units rather than historical or live data; labels are direction-specific. The charts are local source data rather than database records; the strategy catalog and search indexes remain unchanged.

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
