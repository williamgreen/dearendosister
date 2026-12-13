// GET /api/letters → all approved letters (newest first).
import { redis } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const raw = (await redis('LRANGE', 'letters', 0, -1)) || [];
    const letters = raw.map((s) => {
      try {
        const { id, topic, name, body, approvedAt } = JSON.parse(s);
        return { id, topic, name, body, approvedAt };
      } catch { return null; }
    }).filter(Boolean);
    // Cached at the edge for a minute, so newly approved letters appear within ~60s.
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.status(200).json({ letters });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load letters' });
  }
}
