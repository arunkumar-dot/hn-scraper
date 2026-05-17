# HN Scraper

A distributed scraper for Hacker News built with TypeScript, Hono, BullMQ, and Postgres.

## Architecture

POST /ingest → Hono API → Redis (BullMQ) → Worker → HN API → Postgres
GET /item/:id → Hono API → Postgres
GET /stats → Hono API → Postgres + Queue

## Stack

- **Runtime:** Node.js 22 + TypeScript
- **API:** Hono
- **Queue:** BullMQ + Redis
- **Database:** Postgres + Prisma
- **Infra:** Docker Compose

## Setup

```bash
# Start Postgres + Redis
docker compose up -d

# Install dependencies
npm install

# Run migrations
npx prisma migrate dev

# Start worker (Terminal 1)
npm run worker

# Start API (Terminal 2)
npm run api
```

## Endpoints

- `POST /ingest` — enqueue an item ID for scraping
- `GET /item/:id` — fetch a stored item
- `GET /stats` — queue and database stats