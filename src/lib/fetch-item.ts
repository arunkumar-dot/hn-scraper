export interface HnItem {
    id: number,
    type: string,
    by?: string,
    time: number,
    title?: string,
    url?: string,
    text?: string,
    score?: number,
    kids?: number[]
}

async function fetchItem(id: number): Promise<HnItem | null> {

    const res = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)
    if (!res.ok) {
        throw new Error(`HTTP ${res.status} for item ${id}`);
    }
    const data = await res.json() as HnItem | null;

    if (data === null) {
        return null
    }
    return data
}




export { fetchItem };