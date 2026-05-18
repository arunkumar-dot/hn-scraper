import { HnItem } from "./fetch-item";
import 'dotenv/config';
import { prisma } from "./prisma";


async function saveItem(item: HnItem) {
    await prisma.hnItem.upsert({
        where: { id: item.id },
        update: {
            type: item.type,
            by: item.by,
            time: new Date(item.time * 1000),
            text: item.text,
            url: item.url,
            title: item.title,
            score: item.score,
            kids: item.kids,
            rawJson: item as any,
        },
        create: {
            id: item.id,
            type: item.type,
            by: item.by,
            time: new Date(item.time * 1000),
            text: item.text,
            url: item.url,
            title: item.title,
            score: item.score,
            kids: item.kids,
            rawJson: item as any,
        },
    });
    await prisma.$executeRaw`UPDATE  "HnItem" SET "searchVector" = to_tsvector('english', coalesce(${item.title ?? ''},'') || ' ' || coalesce(${item.text ?? ''},'')) WHERE id = ${item.id}`;
}

export { saveItem }