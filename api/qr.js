import { getSlotStatus } from './_db.js';

const REQUIRED_TOKEN = process.env.PAIR_TOKEN || 'vimamods';
const PAIR_WORKER_URL = (process.env.PAIR_WORKER_URL || '').replace(/\/+$/, '');

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const token = req.headers['x-api-token'] || req.query?.token || req.body?.token;
    if (!token) return res.status(401).json({ ok: false, error: 'Token required' });
    if (token !== REQUIRED_TOKEN) return res.status(403).json({ ok: false, error: 'Invalid token' });

    try {
        const slot = await getSlotStatus();
        if (slot.isFull) {
            return res.status(429).json({
                ok: false,
                error: `Slot full (${slot.count}/${slot.max}) on ${slot.appId}.`
            });
        }

        if (PAIR_WORKER_URL) {
            const url = `${PAIR_WORKER_URL}/api/qr?token=${encodeURIComponent(token)}`;
            const upstream = await fetch(url);
            if (!upstream.ok) {
                const errData = await upstream.json().catch(() => ({ ok: false, error: 'QR request failed' }));
                return res.status(upstream.status).json(errData);
            }
            const buf = Buffer.from(await upstream.arrayBuffer());
            res.setHeader('Content-Type', 'image/png');
            return res.status(200).end(buf);
        }

        return res.status(501).json({
            ok: false,
            error: 'Set PAIR_WORKER_URL on Vercel to serve live QR PNG images.'
        });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
}
