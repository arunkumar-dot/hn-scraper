import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { ingestQueue } from "../queue/ingest-queue";
import { prisma } from "../lib/prisma";
import { cors } from 'hono/cors';

const app = new Hono();
app.use('*', cors())
app.get("/health", (c) => {
    return c.json({ ok: true });
});

app.post('/ingest', async (c) => {
    const body = await c.req.json();
    const itemId = body.itemId;
    if (typeof itemId !== 'number') {
        return c.json({ error: 'itemId must be a number' }, 400);
    }

    const job = await ingestQueue.add('ingest-item', { itemId }, { jobId: `item-${itemId}` })
    return c.json({ jobId: job.id, itemId });
})

app.get("/item/:id", async (c) => {
    const id = Number(c.req.param("id"))
    const item = await prisma.hnItem.findUnique({ where: { id } })

    if (item === null) {
        return c.json({ error: "not found" }, 404);
    }
    return c.json(item);
})

app.get("/stats", async (c) => {
    const [count, queueCount] = await Promise.all([
        prisma.hnItem.count(),
        ingestQueue.getJobCounts('waiting', 'active', 'completed', 'failed')
    ])
    return c.json({
        storedItems: count,
        queue: queueCount,
    });
});

app.get("/search", async (c) => {
    const q = c.req.query('q')
    if (!q) return c.json({ error: 'q is required' }, 400)

    const tsQuery = q
        .trim()
        .split(/[\s+]+/)        // split on spaces or + signs
        .filter(Boolean)        // remove empty strings
        .join(' & ');           // join with AND operator
    const result = await prisma.$queryRaw`SELECT id, title, url, by, time, score, ts_rank("searchVector", to_tsquery('english', ${tsQuery})) as rank FROM "HnItem" WHERE "searchVector" @@ to_tsquery('english', ${tsQuery}) AND type = 'story' Order BY rank DESC LIMIT 20`;

    return c.json(result)
});

serve({ fetch: app.fetch, port: 3000 }, () => {
    console.log('API running on http://localhost:3000');
});