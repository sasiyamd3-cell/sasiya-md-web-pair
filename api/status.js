import { getSlotStatus } from './_db.js';

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') return res.status(200).end();

    try {
        const status = await getSlotStatus();
        return res.status(200).json({ ok: true, ...status });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
}
