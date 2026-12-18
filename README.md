# Trade Playbook

A standalone educational strategy reference based on the supplied JDub Trades research. React + Vite frontend, Node.js 24 + Express API, local SQLite database using the built-in Node SQLite driver. No Next.js or external database server.

## Develop locally

```bash
npm ci
npm run db:migrate
npm run server
```

In another terminal:

```bash
npm run dev
```

Open the URL printed by Vite. The API listens on 127.0.0.1:3001. The SQLite database is automatically created, initialized and seeded if needed on startup; the explicit migration command is also repeatable.

## Market Scenarios

The default page is a two-tab workspace. Strategy Finder uses four market-condition selections and a news checkbox to update the potential strategy, directional preference, opening-range preference, and execution requirements immediately. Scenario Reference retains the original situational notes. The rule engine is an unvalidated educational interpretation, not a live or backtested signal.

## Strategy charts and interface

Trade Playbook uses a responsive dark theme and horizontal navigation. Each of the 16 strategy details includes an annotated schematic price path, relevant levels or indicators, and a bullish/bearish toggle. These are original illustrative patterns, not historical prices or backtested results.

## SQLite

By default the database is stored at `data/trade-playbook.sqlite`, relative to the repository. No password or database server is needed. Optionally copy .env.example to .env and set SQLITE_PATH (an absolute path or path relative to the repository) and PORT. Remove the obsolete DATABASE_URL setting if upgrading an existing checkout.

The schema uses an FTS5 trigram index for substring search, triggers to keep the index synchronized, and category/order indexes. The bundled catalog is seeded transactionally without duplicates. The database file and its WAL/SHM sidecars must not be committed. Checklist completion still belongs to the current browser and New York date; no personal data is sent to the server. Existing PostgreSQL rows are not imported.

## Production

```bash
npm ci
npm run build
npm run db:migrate
npm start
```

The server serves the compiled client and API from a single port, bound to loopback for use behind a reverse proxy. For release-directory deployments, configure an absolute SQLITE_PATH in persistent storage writable by the service account. Back up SQLite using its online backup mechanism or stop the application and checkpoint/close the database before copying it; do not copy only the main file while writes are in progress.

No authentication, broker integration, signals or live market data are included. Do not add personal information or private trading data to the public repository.

## Verification

```bash
npm run check
```

See [PROJECT_INDEX.md](PROJECT_INDEX.md) for source, routes, catalog and database indexes. Strategy summaries are educational interpretations of the supplied research; source videos are linked and research limits are indicated. This application is not a backtested or validated trading system.
