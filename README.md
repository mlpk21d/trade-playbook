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

## Electron desktop (Windows)

The original web scripts remain unchanged. To try the desktop app, from a native Windows terminal in the project directory (Node 24 or later):

```bash
npm ci
npm run electron:dev
```

The command builds the Vite frontend and opens Electron with its local backend. You do not need to start the web server separately. Close the app before rebuilding. This desktop development command intentionally uses a production bundle rather than hot reload.

Create an unsigned Windows x64 installer:

```bash
npm run electron:build
```

Find `Trade Playbook Setup.exe` in `out/make/squirrel.windows/x64/`. Build on native Windows rather than WSL; Linux cross-builds require additional Windows packaging tools. `npm run electron:package` builds a native runnable bundle (not an installer) for the current platform. Windows may warn about unsigned installers; distribution signing is not configured.

Electron stores its SQLite database under `app.getPath('userData')/data/trade-playbook.sqlite`. Database initialization happens automatically. The desktop app and the web app have **separate** databases and browser storage; this change does not import existing web data. The persistent custom scheme `trade-playbook://app/` keeps checklist localStorage on a stable origin. A guarded, ephemeral loopback backend serves the existing API to Electron; you do not need to reserve a port. Only approved YouTube source links open externally.

Do not deploy the Electron packaging dependencies on the production web server if not needed; build Vite first, then install production dependencies (Express) or prune development dependencies. Electron itself includes its own Node runtime with SQLite support.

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
