import { getSlotStatus } from './_db.js';

const REQUIRED_TOKEN = process.env.PAIR_TOKEN || 'vimamods';
const PAIR_WORKER_URL = (process.env.PAIR_WORKER_URL || '').replace(/\/+$/, '');

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const token = req.headers['x-api-token'] || req.query?.token || req.body?.token;
    if (!token) return res.status(401).json({ ok: false, error: 'Token required' });
    if (token !== REQUIRED_TOKEN) return res.status(403).json({ ok: false, error: 'Invalid token' });

    const number = String(req.query?.number || '').replace(/\D/g, '');
    if (!number || number.length < 8) {
        return res.status(400).json({ ok: false, error: 'Valid phone number required (e.g. 9477xxxxxxx)' });
    }

    try {
        const slot = await getSlotStatus();
        if (slot.isFull) {
            return res.status(429).json({
                ok: false,
                error: `Slot full (${slot.count}/${slot.max}) on ${slot.appId}. Switch to next app.`
            });
        }

        if (PAIR_WORKER_URL) {
            const url = `${PAIR_WORKER_URL}/api/pair?number=${encodeURIComponent(number)}&token=${encodeURIComponent(token)}`;
            const upstream = await fetch(url);
            const data = await upstream.json().catch(() => ({ ok: false, error: 'Invalid worker response' }));
            return res.status(upstream.status).json(data);
        }

        return res.status(200).json({
            ok: true,
            mode: 'slot-ready',
            appId: slot.appId,
            slotUsage: `${slot.count}/${slot.max}`,
            number,
            message: 'Slot available. Set PAIR_WORKER_URL on Vercel to stream live WhatsApp pairing codes.'
        });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
}
