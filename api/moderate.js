// GET  /api/moderate?id&action&sig → confirmation page (safe for email link scanners, changes nothing)
// POST /api/moderate               → performs approve / reject / remove
import { redis, verify, sign, escapeHtml, page, sendHtml, TOPIC_LABELS } from './_lib.js';

const ACTIONS = {
  approve: { verb: 'Approve', done: 'Approved! It will appear on the site within a minute.' },
  reject: { verb: 'Reject', done: "Rejected. The letter has been deleted and won't be published." },
  remove: { verb: 'Remove', done: 'Removed. The letter is no longer on the site.' },
};

function letterBlock(l) {
  return `<span class="topic">${escapeHtml(TOPIC_LABELS[l.topic] || l.topic)}</span>
    <div class="letter">${escapeHtml(l.body)}</div>
    <p class="sign">With love, ${escapeHtml(l.name || 'a sister')}</p>`;
}

async function findApproved(id) {
  const raw = (await redis('LRANGE', 'letters', 0, -1)) || [];
  for (const s of raw) {
    try { if (JSON.parse(s).id === id) return { raw: s, letter: JSON.parse(s) }; } catch {}
  }
  return null;
}

export default async function handler(req, res) {
  const src = req.method === 'POST' ? req.body || {} : req.query || {};
  const { id, action, sig } = src;

  if (!ACTIONS[action] || !verify(id, action, sig)) {
    return sendHtml(res, 403, page('Link not valid', `<h1>This link isn't valid</h1><p class="muted">It may have been copied incorrectly. Try opening it from the original email again.</p>`));
  }

  try {
    let letter = null;
    let approvedRaw = null;
    if (action === 'remove') {
      const found = await findApproved(id);
      if (found) { letter = found.letter; approvedRaw = found.raw; }
    } else {
      const s = await redis('GET', `pending:${id}`);
      if (s) letter = JSON.parse(s);
    }

    if (!letter) {
      return sendHtml(res, 410, page('Already handled', `<h1>Already handled</h1><p class="muted">This letter has already been dealt with (or it expired after 60 days without a review). Nothing else to do.</p>`));
    }

    if (req.method === 'GET') {
      const a = ACTIONS[action];
      return sendHtml(res, 200, page(`${a.verb} letter`, `
        <h1>${a.verb} this letter?</h1>
        ${letterBlock(letter)}
        <form method="POST" action="/api/moderate" class="actions">
          <input type="hidden" name="id" value="${escapeHtml(id)}">
          <input type="hidden" name="action" value="${escapeHtml(action)}">
          <input type="hidden" name="sig" value="${escapeHtml(sig)}">
          <button type="submit" class="${action === 'approve' ? 'approve' : 'reject approve'}">Yes, ${a.verb.toLowerCase()}</button>
        </form>`));
    }

    if (req.method !== 'POST') return sendHtml(res, 405, page('Not allowed', '<h1>Not allowed</h1>'));

    if (action === 'approve') {
      const published = { ...letter, approvedAt: new Date().toISOString() };
      await redis('LPUSH', 'letters', JSON.stringify(published));
      await redis('DEL', `pending:${id}`);
    } else if (action === 'reject') {
      await redis('DEL', `pending:${id}`);
    } else if (action === 'remove') {
      await redis('LREM', 'letters', 0, approvedRaw);
    }

    const removeLink = action === 'approve'
      ? `<p class="muted" style="margin-top:24px">Changed your mind later? <a href="/api/moderate?${new URLSearchParams({ id, action: 'remove', sig: sign(id, 'remove') })}">Remove this letter from the site</a> (bookmark this page to find it again).</p>`
      : '';

    return sendHtml(res, 200, page('Done', `<h1>${ACTIONS[action].done}</h1>${letterBlock(letter)}${removeLink}<p><a href="/" class="btn reject">Go to the site</a></p>`));
  } catch (err) {
    console.error(err);
    return sendHtml(res, 500, page('Something went wrong', `<h1>Something went wrong</h1><p class="muted">Please try the link again in a moment.</p>`));
  }
}
