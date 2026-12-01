import { MongoClient } from 'mongodb';

const sessionUri =
    process.env['sasiya-deta'] ||
    process.env.SASIYA_DETA ||
    process.env.SESSION_MONGO_URI ||
    'mongodb+srv://herovimuvimu_db_user:6aKwpHpZM34o2Kf0@cluster0.v4q1fn8.mongodb.net/MAIRADB?retryWrites=true&w=majority';

const appId = process.env.APP_ID || 'app-1';
const maxPerApp = Math.max(1, Number(process.env.MAX_SESSIONS_PER_APP || 30));

let client;
let connected = false;

export async function getSessionCollection() {
    if (!client) {
        client = new MongoClient(sessionUri, { maxPoolSize: 4 });
    }
    if (!connected) {
        await client.connect();
        connected = true;
    }
    return client
        .db(process.env.SESSION_DB_NAME || 'MAIRADB')
        .collection(process.env.SESSION_COLLECTION_NAME || 'sessions');
}

export async function getSlotStatus() {
    const col = await getSessionCollection();
    const count = await col.countDocuments({ appId });
    return {
        appId,
        appLabel: process.env.APP_LABEL || appId,
        count,
        max: maxPerApp,
        available: Math.max(0, maxPerApp - count),
        isFull: count >= maxPerApp,
        linkedVia: process.env['sasiya-deta'] ? 'sasiya-deta' : 'fallback'
    };
}
