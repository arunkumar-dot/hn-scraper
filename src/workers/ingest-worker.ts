import { Worker } from "bullmq";
import { fetchItem } from "../lib/fetch-item";
import { saveItem } from "../lib/save-item";
import { connection, IngestJobData } from "../queue/ingest-queue";


const ingestWorker = new Worker<IngestJobData>('hn-injest', async (job) => {
    const { itemId } = job.data;
    console.log(`Processing item ${itemId}`);
    const item = await fetchItem(itemId);
    if (item === null) {
        console.log(`Item ${itemId}: not found, skipping`);
        return { status: 'skipped' };
    }
    await saveItem(item);
    console.log(`Item ${itemId}: saved successfully`);
    return { status: 'success' };
}, {
    connection,
    concurrency: 50,
});
ingestWorker.on('completed', (job, result) => {
    console.log(`Job ${job.id} completed:`, result);
});

ingestWorker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err.message);
});

console.log('Worker started, waiting for jobs...');
export { ingestWorker };