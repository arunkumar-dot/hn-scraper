import { ingestQueue } from '../queue/ingest-queue';

const TEST_IDS = [1, 8863, 9224, 121003, 1000];

for (const id of TEST_IDS) {
  await ingestQueue.add(
    'ingest-item',
    { itemId: id },
    { jobId: `item-${id}` }   // deduplication key
  );
  console.log(`Enqueued item ${id}`);
}

await ingestQueue.close();
console.log('Done');