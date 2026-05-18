# HN Scraper

A distributed scraper and search engine for Hacker News built with TypeScript, Hono, BullMQ, and Postgres. Currently has 2.6 million items indexed with full-text search.

## What I Built

A distributed pipeline that ingests Hacker News — 42 million posts and comments — into a searchable Postgres database. The backfill system uses a checkpoint/resume pattern so it can run for days without losing progress. Full-text search is powered by Postgres tsvector and a GIN index.

## Architecture

```
POST /ingest  → Hono API → Redis (BullMQ) → Worker → HN API → Postgres
GET /item/:id → Hono API → Postgres
GET /search?q → Hono API → Postgres (tsvector + GIN index)
GET /stats    → Hono API → Postgres + Queue
```

## How It Works

1. Backfill script fetches the current max item ID from HN's Firebase API and enqueues IDs in batches of 500 into Redis, saving a checkpoint after each batch so it can resume if interrupted
2. Worker processes pull jobs from the queue with concurrency 50 — each worker fetches the item from HN's API and upserts it into Postgres
3. Missing items (HN returns null for gaps in the sequence) are skipped gracefully — failed items retry up to 5 times with exponential backoff
4. Each saved item gets a tsvector column populated from its title and text
5. The search API queries using Postgres full-text search, returning results ranked by ts_rank

## Key Engineering Decisions

- **Upsert over insert** — HN items are mutable (scores change, comment counts grow). Using upsert means the same job can run multiple times safely — no duplicate key crashes, no stale data. Critical when workers retry failed jobs.
- **Postgres FTS over Elasticsearch** — For read-heavy search over structured text, Postgres full-text search with a GIN index is fast enough at millions of rows and eliminates operational complexity. No separate search cluster, no sync lag, one fewer moving part.
- **Exponential backoff** — Retrying immediately after failure hammers a struggling API. Backoff gives HN's servers breathing room and prevents a thundering herd when many jobs fail simultaneously. Waits 1s → 2s → 4s → 8s → 16s between attempts.
- **Checkpoint/resume** — Backfilling 42 million items takes days. The checkpoint saves progress after every 500-item batch so if the script crashes or the machine restarts, it resumes exactly where it left off.

## Scale

- **2,604,798** items ingested
- **0** failed jobs during overnight backfill
- Full-text search across all stories using Postgres tsvector + GIN index
- Worker concurrency: 50 parallel fetches per process

## Stack

- **Runtime:** Node.js 22 + TypeScript
- **API:** Hono
- **Queue:** BullMQ + Redis
- **Database:** Postgres + Prisma
- **Search:** Postgres full-text search (tsvector + GIN index)
- **Infra:** Docker Compose
- **Frontend:** Next.js 14 + Tailwind CSS

## Setup

```bash
# Start Postgres + Redis
docker compose up -d

# Install dependencies
npm install

# Run migrations
npx prisma migrate dev

# Generate Prisma client
npx prisma generate

# Terminal 1 — start worker
npm run worker

# Terminal 2 — start API
npm run api

# Terminal 3 — run backfill (fetches all HN items)
npm run backfill

# Terminal 4 — start frontend
cd frontend && npm run dev
```

## Endpoints

- `POST /ingest` — enqueue an item ID for scraping
- `GET /item/:id` — fetch a stored item
- `GET /search?q=` — full-text search over stored items
- `GET /stats` — queue and database stats

## What I Learned

Prisma 7 introduced breaking changes that weren't well documented — the database URL moved from schema.prisma to a config file and the runtime client needs an explicit adapter. Debugging this while keeping 2.6M rows intact taught me to never run prisma migrate reset on a database with real data. I'd also move the search vector population into a background job rather than doing it inline on every save — it adds latency to every write but kept it simple for now.

## What's Next

- [ ] Deploy to Hetzner VPS for public access
- [ ] Add Reddit as a second corpus (same infrastructure, new fetcher)
- [ ] Backfill search vectors for existing items
- [ ] Add date range and score filters to search
- [ ] Semantic search with pgvector embeddings