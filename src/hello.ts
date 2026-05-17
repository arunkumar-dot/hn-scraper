import { fetchItem } from "./lib/fetch-item";
import { saveItem } from "./lib/save-item";

async function main() {
    const ids = [8863, 999999999999, 1]
    for (const id of ids) {
        try {
            const item = await fetchItem(id);
            if(item !== null){
                await saveItem(item);
                console.log('Saved item', item.id);
            }
            if (item === null) {
                console.log(`Item ${id} not found!`)
            }
            else {
                console.log(`Item ${id}: "${item.title ?? '(no title)'}" by ${item.by ?? '(unknown)'}`);
                const date = new Date(item.time * 1000);
                console.log(`  Posted: ${date.toISOString()}`);
            }

        }
        catch (err) {
            console.error(`Item ${id}: request failed —`, err);
        }
    }
}

main();