// POST /api/subscribe → adds an email to the mailing list (a Redis set called "subscribers").
import { redis, rateLimit } from './_lib.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { email, website } = req.body || {};
  if (website) return res.status(200).json({ ok: true }); // honeypot

  const clean = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(clean) || clean.length > 254) {
    return res.status(400).json({ error: 'That email address doesn’t look quite right.' });
  }

  try {
    if (!(await rateLimit(req, 'subscribe', 10, 60 * 60))) {
      return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    }
    await redis('SADD', 'subscribers', clean);
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'We couldn’t sign you up just now. Please try again.' });
  }
}
