// POST /api/submit → stores a pending letter and emails the moderator approve/reject links.
import crypto from 'node:crypto';
import { redis, sendEmail, moderationLink, escapeHtml, rateLimit, TOPIC_IDS, TOPIC_LABELS } from './_lib.js';

const PENDING_TTL = 60 * 60 * 24 * 60; // pending letters expire after 60 days if never reviewed

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { body, topic, name, website } = req.body || {};

  // Honeypot: bots fill the hidden "website" field. Pretend it worked.
  if (website) return res.status(200).json({ ok: true });

  const text = typeof body === 'string' ? body.trim().replace(/\r\n/g, '\n') : '';
  const signoff = typeof name === 'string' ? name.trim().slice(0, 40) : '';
  if (text.length < 40) return res.status(400).json({ error: 'Your letter is a little short. Could you write a few more words?' });
  if (text.length > 3000) return res.status(400).json({ error: 'Your letter is a little long. Please keep it under 3000 characters.' });
  if (!TOPIC_IDS.includes(topic)) return res.status(400).json({ error: 'Please choose what your letter is about.' });

  try {
    if (!(await rateLimit(req, 'submit', 5, 60 * 60))) {
      return res.status(429).json({ error: "You've sent a few letters already. Please try again a bit later." });
    }

    const id = crypto.randomUUID();
    const letter = { id, topic, name: signoff, body: text, submittedAt: new Date().toISOString() };
    await redis('SET', `pending:${id}`, JSON.stringify(letter), 'EX', PENDING_TTL);

    const approve = moderationLink(req, id, 'approve');
    const reject = moderationLink(req, id, 'reject');
    const label = TOPIC_LABELS[topic];

    await sendEmail({
      to: process.env.MODERATOR_EMAIL,
      subject: `New letter to review · ${label}`,
      text: `A new letter (${label}) has been submitted.\n\n${text}\n\nSigned: ${signoff || 'a sister'}\n\nApprove: ${approve}\nReject: ${reject}`,
      html: `
        <div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;color:#2B0A0B">
          <p style="font-size:22px;margin:0 0 4px">dear endo <span style="color:#AA0003">sister</span></p>
          <p style="color:#5c3a3b;margin:0 0 20px">A new letter is waiting for you.</p>
          <p style="display:inline-block;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#AA0003;border:1px solid #AA0003;border-radius:99px;padding:4px 10px;margin:0">${escapeHtml(label)}</p>
          <div style="background:#FFF3B2;border-radius:14px;padding:22px;margin:14px 0;font-family:Georgia,serif;font-size:17px;line-height:1.55;white-space:pre-line">${escapeHtml(text)}</div>
          <p style="text-align:right;color:#AA0003;margin:0 0 24px">With love, ${escapeHtml(signoff || 'a sister')}</p>
          <a href="${approve}" style="display:inline-block;background:#AA0003;color:#FFF3B2;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:99px;margin-right:8px">Approve</a>
          <a href="${reject}" style="display:inline-block;background:#ffffff;color:#AA0003;border:2px solid #AA0003;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:99px">Reject</a>
          <p style="color:#5c3a3b;font-size:12px;margin-top:24px">Each button opens a page where you confirm with one more tap. This stops email security scanners from approving letters by accident.</p>
        </div>`,
    });

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong posting your letter. Please try again.' });
  }
}
