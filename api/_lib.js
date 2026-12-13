// Shared helpers for the API routes. Files starting with "_" are not deployed as routes by Vercel.
// No npm dependencies: Upstash Redis and Resend are both called over plain HTTPS.
import crypto from 'node:crypto';

// Keep in sync with TOPICS in public/app.js
export const TOPIC_IDS = ['dismissed', 'diagnosis', 'pain-days', 'surgery', 'fertility', 'work', 'love', 'mind', 'hope'];
export const TOPIC_LABELS = {
  dismissed: 'Being dismissed', diagnosis: 'Diagnosis', 'pain-days': 'Pain days', surgery: 'Surgery & treatment',
  fertility: 'Fertility', work: 'Work & study', love: 'Love & relationships', mind: 'Mental health', hope: 'Hope',
};

/* ---------------- Redis (Upstash REST) ---------------- */
// Works with the env vars from the Vercel Marketplace Upstash integration (KV_*) or a direct Upstash setup.
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export async function redis(...command) {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error('Redis is not configured');
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(`Redis error: ${data.error || res.status}`);
  return data.result;
}

/* ---------------- Signed moderation links ---------------- */
function secret() {
  const s = process.env.MODERATION_SECRET;
  if (!s || s.length < 16) throw new Error('MODERATION_SECRET must be set (16+ characters)');
  return s;
}
export function sign(id, action) {
  return crypto.createHmac('sha256', secret()).update(`${action}:${id}`).digest('base64url');
}
export function verify(id, action, sig) {
  if (typeof id !== 'string' || typeof sig !== 'string') return false;
  const expected = Buffer.from(sign(id, action));
  const given = Buffer.from(sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

export function moderationLink(req, id, action) {
  const q = new URLSearchParams({ id, action, sig: sign(id, action) });
  return `${siteUrl(req)}/api/moderate?${q}`;
}

/* ---------------- Email (Resend) ---------------- */
export async function sendEmail({ to, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'Dear Endo Sister <onboarding@resend.dev>',
      to,
      subject,
      html,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status} ${await res.text()}`);
}

/* ---------------- Misc ---------------- */
export const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
}

// Fixed-window rate limit. Returns true if the request is allowed.
// Only a short hash of the IP is used as a key; it expires with the window and is never stored with letters.
export async function rateLimit(req, bucket, limit, windowSeconds) {
  const ipHash = crypto.createHash('sha256').update(clientIp(req)).digest('hex').slice(0, 16);
  const key = `rl:${bucket}:${ipHash}`;
  const count = await redis('INCR', key);
  if (count === 1) await redis('EXPIRE', key, windowSeconds);
  return count <= limit;
}

// Minimal branded HTML page for the moderation screens.
export function page(title, inner) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${escapeHtml(title)} · Dear Endo Sister</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&family=Gochi+Hand&family=Instrument+Serif&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#FBF3EE;color:#2B0A0B;font:17px/1.6 'DM Sans',system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box}
.card{max-width:620px;width:100%;background:#FFF3B2;border-radius:22px;padding:40px;box-shadow:0 18px 40px -18px rgba(122,0,2,.35)}
.mark{font:2rem 'Gochi Hand',cursive;margin:0 0 20px}.mark span{color:#AA0003}
h1{font:400 2.4rem/1.1 'Instrument Serif',serif;margin:0 0 12px}
.topic{display:inline-block;font:700 .72rem/1 'DM Sans';letter-spacing:.14em;text-transform:uppercase;color:#AA0003;border:1.5px solid #AA0003;border-radius:99px;padding:6px 10px}
.letter{background:#fff;border-radius:14px;padding:24px;margin:16px 0;font:1.25rem/1.55 'Instrument Serif',serif;white-space:pre-line}
.sign{font:1.4rem 'Gochi Hand',cursive;color:#AA0003;text-align:right;margin:0}
.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}
button,.btn{font:700 1rem 'DM Sans';border-radius:99px;padding:14px 26px;border:2px solid #AA0003;cursor:pointer;text-decoration:none;display:inline-block}
.approve{background:#AA0003;color:#FFF3B2}.reject{background:transparent;color:#AA0003}
.muted{color:#5c3a3b;font-size:.92rem}
</style></head><body><main class="card"><p class="mark">dear endo <span>sister</span></p>${inner}</main></body></html>`;
}

export function sendHtml(res, status, html) {
  res.status(status).setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(html);
}
