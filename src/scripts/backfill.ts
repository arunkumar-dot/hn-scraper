import { prisma } from '../lib/prisma';
import { ingestQueue } from '../queue/ingest-queue';

const BATCH_SIZE = 500;

async function fetchMaxItem(): Promise<number> {
    const res = await fetch(`https://hacker-news.firebaseio.com/v0/maxitem.json`)
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json() as number | null;

    return data ?? 0;
}

async function main() {
    const maxItem = await fetchMaxItem();
    console.log(`HN max item: ${maxItem}`);
    const checkpoint = await prisma.ingestCheckpoint.upsert({
        where: { name: 'backfill' },
        create: { name: 'backfill', lastItemId: 0 },
        update: {},
    });
    let currentId = checkpoint.lastItemId + 1;
    console.log(`Resuming from item ${currentId}`);
    while (currentId <= maxItem) {
        const batch = []

        for (let id = currentId; id < currentId + BATCH_SIZE && id <= maxItem; id++) {
            batch.push({
                name: 'ingest-item',
                data: { itemId: id },
                opts: { jobId: `item-${id}` }
            });
        }
        await ingestQueue.addBulk(
            batch
        )
        await prisma.ingestCheckpoint.update({
            where: { name: 'backfill' },
            data: { lastItemId: currentId + BATCH_SIZE - 1 }
        });
        currentId += BATCH_SIZE;
        console.log(`Added ${batch.length} jobs, next: ${currentId}`);
        const percent = ((currentId / maxItem) * 100).toFixed(2);
        console.log(`Enqueued up to ${currentId} / ${maxItem} (${percent}%)`);
    }
    await ingestQueue.close();
    await prisma.$disconnect();
    console.log('Backfill enqueuing complete');
    process.exit(0);
}



main();