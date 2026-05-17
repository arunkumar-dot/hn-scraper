import { Queue } from "bullmq";
import Redis from "ioredis";

export const connection = new Redis({
    host: "localhost",
    port: 6379,
    maxRetriesPerRequest: null,
});

export interface IngestJobData {
    itemId: number;
}
export const ingestQueue = new Queue<IngestJobData>('hn-injest', {
    connection,
    defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
    }
})