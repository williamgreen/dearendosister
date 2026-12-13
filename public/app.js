// Dear Endo Sister: front-end
// Topics are defined once here and mirrored in api/_lib.js (keep the ids in sync).
const TOPICS = [
  { id: 'dismissed', label: 'Being dismissed' },
  { id: 'diagnosis', label: 'Diagnosis' },
  { id: 'pain-days', label: 'Pain days' },
  { id: 'surgery', label: 'Surgery & treatment' },
  { id: 'fertility', label: 'Fertility' },
  { id: 'work', label: 'Work & study' },
  { id: 'love', label: 'Love & relationships' },
  { id: 'mind', label: 'Mental health' },
  { id: 'hope', label: 'Hope' },
];
const topicLabel = (id) => TOPICS.find((t) => t.id === id)?.label ?? 'A letter';

// Shown only when the API isn't reachable (e.g. opening the site locally without a backend).
const SAMPLE_LETTERS = [
  { id: 's1', topic: 'dismissed', name: 'Sam', body: "I know you've been told it's normal. That every woman has bad periods. That you just need to toughen up.\n\nI was told that for eleven years. I'm writing to tell you what I wish someone had told me: you are not exaggerating. You know your body. Keep asking. Keep pushing. You deserve to be believed the first time." },
  { id: 's2', topic: 'pain-days', name: 'a sister', body: "If you're reading this curled up with a hot water bottle, I'm sending you the biggest hug.\n\nToday doesn't have to be productive. Getting through it is enough. Cancel the plans. Lie down. You are not lazy, you are in pain, and resting is not giving up." },
  { id: 's3', topic: 'diagnosis', name: 'R.', body: "When I finally got my diagnosis I cried, and I didn't know if it was relief or grief. It was both.\n\nIt's okay to feel all of it. A name for it doesn't fix everything, but it does mean you were right all along. Be so proud of yourself for getting here." },
  { id: 's4', topic: 'hope', name: 'Jess', body: "Five years ago I couldn't imagine a good day. Now I have more of them than bad ones.\n\nIt isn't a straight line, and some months are still hard. But it does change. You'll laugh until your stomach hurts for the right reasons again. Hold on for that." },
  { id: 's5', topic: 'work', name: 'Priya', body: "To the sister who has smiled through a meeting while her insides felt like they were being wrung out: I see you.\n\nYou are not less capable because you need adjustments. Ask for them. The right people will understand, and the ones who don't are not your measure." },
  { id: 's6', topic: 'love', name: 'M', body: "I was so scared nobody would want to deal with 'all of this'. I apologised constantly.\n\nYou don't need to apologise for being ill. The people who love you will want to sit on the bathroom floor with you. Let them." },
  { id: 's7', topic: 'mind', name: 'a sister', body: "Chronic pain is exhausting in ways people can't see. If your mind feels as tired as your body, that makes complete sense.\n\nPlease be gentle with yourself, and please talk to someone. Needing support for your mental health is part of looking after your endo, not separate from it." },
];

const $ = (sel, root = document) => root.querySelector(sel);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- nav ---------------- */
const navToggle = $('.nav-toggle');
const navLinks = $('#nav-links');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});
navLinks.addEventListener('click', (e) => {
  if (e.target.closest('a')) { navLinks.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
});

/* ---------------- letters deck ---------------- */
const deck = $('#deck');
const countEl = $('#count');
const prevBtn = $('#prev');
const nextBtn = $('#next');
let allLetters = [];
let filtered = [];
let index = 0;
let activeTopic = 'all';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function renderTopics() {
  const wrap = $('#topics');
  const opts = [{ id: 'all', label: 'All letters' }, ...TOPICS];
  wrap.innerHTML = opts.map((t) =>
    `<button class="chip" role="radio" aria-checked="${t.id === activeTopic}" data-topic="${t.id}">${t.label}</button>`
  ).join('');
  wrap.onclick = (e) => {
    const btn = e.target.closest('[data-topic]');
    if (!btn) return;
    activeTopic = btn.dataset.topic;
    renderTopics();
    applyFilter();
  };
}

function applyFilter() {
  filtered = activeTopic === 'all' ? allLetters : allLetters.filter((l) => l.topic === activeTopic);
  index = 0;
  buildDeck();
}

function letterHtml(l) {
  const name = l.name?.trim() ? escapeHtml(l.name.trim()) : 'a sister';
  return `
    <div class="letter-inner">
      <img class="letter-stamp" src="/assets/stamp.svg" alt="" />
      <span class="letter-topic">${escapeHtml(topicLabel(l.topic))}</span>
      <p class="letter-greeting">Dear endo sister,</p>
      <div class="letter-body" tabindex="0">${escapeHtml(l.body)}</div>
      <p class="letter-sign"><small>With love,</small>${name}</p>
    </div>`;
}

function buildDeck() {
  deck.innerHTML = '';
  if (!filtered.length) {
    deck.innerHTML = `<div class="deck-empty">No letters about this yet.<br/>Could you write the first one?</div>`;
    updateControls();
    return;
  }
  filtered.forEach((l, i) => {
    const el = document.createElement('article');
    el.className = 'letter';
    el.dataset.i = i;
    el.setAttribute('aria-label', `Letter ${i + 1} of ${filtered.length}`);
    el.innerHTML = letterHtml(l);
    deck.appendChild(el);
  });
  layout();
}

function layout() {
  [...deck.children].forEach((el) => {
    const i = Number(el.dataset.i);
    const pos = i - index;
    el.classList.remove('fly-left', 'fly-right');
    el.dataset.pos = pos >= 0 && pos <= 2 ? String(pos) : 'hidden';
    el.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
    el.style.transform = '';
  });
  updateControls();
}

function updateControls() {
  const n = filtered.length;
  countEl.textContent = n ? `Letter ${index + 1} of ${n}` : '';
  prevBtn.disabled = index <= 0;
  nextBtn.disabled = index >= n - 1;
}

function go(dir) {
  const next = index + dir;
  if (next < 0 || next >= filtered.length) return;
  if (dir > 0) {
    const current = deck.querySelector(`[data-i="${index}"]`);
    current?.classList.add('fly-left');
    index = next;
    setTimeout(layout, 450);
    // keep the flying card visible briefly before re-layout
    deck.querySelectorAll('.letter').forEach((el) => {
      const pos = Number(el.dataset.i) - index;
      if (el !== current) el.dataset.pos = pos >= 0 && pos <= 2 ? String(pos) : 'hidden';
    });
    updateControls();
  } else {
    index = next;
    layout();
  }
}

prevBtn.addEventListener('click', () => go(-1));
nextBtn.addEventListener('click', () => go(1));
$('#shuffle').addEventListener('click', () => { filtered = shuffle(filtered); index = 0; buildDeck(); });

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  const r = deck.getBoundingClientRect();
  const visible = r.top < innerHeight && r.bottom > 0;
  if (!visible) return;
  if (e.key === 'ArrowRight') go(1);
  if (e.key === 'ArrowLeft') go(-1);
});

// Swipe / drag the top letter
let drag = null;
deck.addEventListener('pointerdown', (e) => {
  const card = e.target.closest('.letter[data-pos="0"]');
  if (!card || e.target.closest('.letter-body') && e.pointerType === 'mouse') return;
  drag = { card, x: e.clientX, y: e.clientY, dx: 0, moved: false };
});
deck.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (!drag.moved && Math.abs(drag.dx) > 8 && Math.abs(drag.dx) > Math.abs(dy)) {
    drag.moved = true;
    drag.card.classList.add('dragging');
    drag.card.setPointerCapture(e.pointerId);
  }
  if (drag.moved) drag.card.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx / 20}deg)`;
});
const endDrag = () => {
  if (!drag) return;
  const { card, dx, moved } = drag;
  drag = null;
  if (!moved) return;
  card.classList.remove('dragging');
  card.style.transform = '';
  if (dx < -80) go(1);
  else if (dx > 80) go(-1);
};
deck.addEventListener('pointerup', endDrag);
deck.addEventListener('pointercancel', endDrag);

async function loadLetters() {
  try {
    const res = await fetch('/api/letters', { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    allLetters = shuffle(data.letters || []);
    if (!allLetters.length) {
      deck.innerHTML = `<div class="deck-empty">The letterbox is waiting for its first letter.<br/>Would you write it?</div>`;
      return;
    }
  } catch {
    allLetters = shuffle(SAMPLE_LETTERS);
    $('#preview-note').hidden = false;
  }
  applyFilter();
}

/* ---------------- write form ---------------- */
const form = $('#letter-form');
const body = $('#body');
const charCount = $('#char-count');
const msg = $('#letter-msg');
let chosenTopic = null;

const pick = $('#topic-pick');
pick.innerHTML = TOPICS.map((t) => `<button type="button" class="chip" data-topic="${t.id}" aria-pressed="false">${t.label}</button>`).join('');
pick.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-topic]');
  if (!btn) return;
  chosenTopic = btn.dataset.topic;
  pick.querySelectorAll('.chip').forEach((c) => {
    const on = c === btn;
    c.classList.toggle('selected', on);
    c.setAttribute('aria-pressed', String(on));
  });
});

body.addEventListener('input', () => { charCount.textContent = body.value.length; });

function setMsg(el, text, ok) {
  el.textContent = text;
  el.className = `form-msg ${ok ? 'ok' : 'err'}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = body.value.trim();
  if (!chosenTopic) return setMsg(msg, 'Please choose what your letter is about.', false);
  if (text.length < 40) return setMsg(msg, 'Your letter is a little short. Could you write a few more words?', false);
  if (!$('#agree').checked) return setMsg(msg, 'Please agree to the community guidelines first.', false);

  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  setMsg(msg, 'Posting…', true);
  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ body: text, topic: chosenTopic, name: $('#name').value.trim(), website: form.website.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    form.reset();
    chosenTopic = null;
    pick.querySelectorAll('.chip').forEach((c) => { c.classList.remove('selected'); c.setAttribute('aria-pressed', 'false'); });
    charCount.textContent = '0';
    setMsg(msg, "Thank you. Your letter is in the post. Once it's been read, it'll join the letterbox.", true);
  } catch (err) {
    setMsg(msg, err.message === 'Failed to fetch' ? "We couldn't reach the letterbox. Please try again." : err.message, false);
  } finally {
    btn.disabled = false;
  }
});

/* ---------------- subscribe ---------------- */
const subForm = $('#subscribe-form');
subForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = subForm.querySelector('.form-msg');
  const btn = subForm.querySelector('button');
  btn.disabled = true;
  try {
    const res = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: subForm.email.value.trim(), website: subForm.website.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    subForm.reset();
    setMsg(out, "You're on the list. Keep an eye on your inbox.", true);
  } catch (err) {
    setMsg(out, err.message === 'Failed to fetch' ? "We couldn't sign you up just now. Please try again." : err.message, false);
  } finally {
    btn.disabled = false;
  }
});

renderTopics();
loadLetters();
