# Trade Playbook

A standalone educational strategy reference based on the supplied JDub Trades research. React + Vite frontend, Node.js 24 + Express API, PostgreSQL catalog. No Next.js.

## Develop locally

```bash
npm ci
npm run server
```

In another terminal:

```bash
npm run dev
```

Open the URL printed by Vite. The API listens on 127.0.0.1:3001. The application works with a bundled read-only catalog when DATABASE_URL is unset.

## PostgreSQL

Create a database and role with permissions to create the catalog and the pg_trgm extension. Copy .env.example to .env and set DATABASE_URL. Then run:

```bash
npm run db:migrate
npm run server
```

The migration is repeatable and seeds the catalog. Search uses the GIN trigram index and the category/order index. A configured but unavailable database fails visibly rather than silently falling back. Checklist completion is local to the current browser and New York date; no personal data is sent to the server.

## Production

```bash
npm ci
npm run build
npm run db:migrate
npm start
```

The server serves the compiled client and API from a single port, bound to loopback for use behind a reverse proxy. No authentication, broker integration, signals, or live market data are included. Do not add personal information or private trading data to the public repository.

## Verification

```bash
npm run check
```

See [PROJECT_INDEX.md](PROJECT_INDEX.md) for source, routes, catalog and database indexes. Strategy summaries are educational interpretations of the supplied research; source videos are linked and research limits are indicated. This application is not a backtested or validated trading system.
