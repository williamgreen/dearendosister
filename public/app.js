// Dear Endo Sister: front-end (shared by every page)
// Topic ids must match TOPIC_IDS in api/_lib.js.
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
const THEMES = ['t-lemon', 't-sky', 't-slipper', 't-peach', 't-mint', 't-paper'];

// Shown only when the API can't be reached (local design preview). Never shown on a connected site.
const SAMPLE_LETTERS = [
  { topic: 'dismissed', name: 'Sam', body: "I know you've been told it's normal. That every woman has bad periods. That you just need to toughen up.\n\nI was told that for eleven years. I'm writing to tell you what I wish someone had told me: you are not exaggerating. You know your body. Keep asking. You deserve to be believed the first time." },
  { topic: 'pain-days', name: '', body: "If you're reading this curled around a hot water bottle, I'm sending you the gentlest hug.\n\nToday doesn't have to be productive. Getting through it is enough. Cancel the plans. Lie down. You are not lazy, you are in pain, and resting is not giving up." },
  { topic: 'diagnosis', name: 'R.', body: "When I finally got my diagnosis I cried, and I didn't know if it was relief or grief. It was both.\n\nIt's okay to feel all of it. A name doesn't fix everything, but it does mean you were right all along. Be so proud of yourself for getting here." },
  { topic: 'hope', name: 'Jess', body: "Five years ago I couldn't imagine a good day. Now I have more of them than bad ones.\n\nIt isn't a straight line, and some months are still hard. But it does change. You'll laugh until your stomach hurts for the right reasons again. Hold on for that." },
  { topic: 'work', name: 'Priya', body: "To the sister who has smiled through a meeting while her insides felt like they were being wrung out: I see you.\n\nYou are not less capable because you need adjustments. Ask for them. The right people will understand, and the ones who don't are not your measure." },
  { topic: 'love', name: 'M', body: "I was so scared nobody would want to deal with 'all of this'. I apologised constantly.\n\nYou don't need to apologise for being ill. The people who love you will want to sit on the bathroom floor with you. Let them." },
  { topic: 'mind', name: '', body: "Chronic pain is exhausting in ways people can't see. If your mind feels as tired as your body, that makes complete sense.\n\nPlease be gentle with yourself, and please talk to someone. Looking after your mental health is part of looking after your endo, not separate from it." },
];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const failedFetch = (e) => e instanceof TypeError;

/* ============ letters reader (home page only) ============ */
const track = $('#track');
if (track) {
  const countEl = $('#count');
  const prev = $('#prev');
  const next = $('#next');
  const select = $('#topic');
  let all = [];
  let active = 0;

  select.innerHTML = `<option value="all">All letters</option>` + TOPICS.map((t) => `<option value="${t.id}">${t.label}</option>`).join('');

  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const introCard = () => `
    <article class="card t-rose intro" data-intro>
      <div class="card-top label"><span>Dear endo sister</span><span class="star">★</span></div>
      <div>
        <h1>Letters from women who were <em>dismissed.</em></h1>
      </div>
      <div style="display:grid;gap:22px">
        <p>Written by people living with endometriosis, for anyone who needs to hear: you're not imagining it, and you're not alone.</p>
        <span class="swipe-hint label">Swipe to read <span aria-hidden="true">→</span></span>
      </div>
    </article>`;

  const letterCard = (l, i) => `
    <article class="card ${THEMES[i % THEMES.length]}" aria-label="Letter about ${esc(topicLabel(l.topic))}">
      <div class="card-top label"><span>No. ${String(l.no).padStart(3, '0')}</span><span class="star">★</span><span>${esc(topicLabel(l.topic))}</span></div>
      <h2 class="card-greet">Dear endo sister,</h2>
      <div class="card-body" tabindex="0">${esc(l.body)}</div>
      <div class="card-sign"><span class="label">With love,</span><strong>${esc(l.name?.trim() || 'a sister')}</strong></div>
    </article>`;

  const emptyCard = (msg) => `
    <article class="card t-lemon empty">
      <p>${msg}</p>
      <button class="pill" data-write>Write a letter</button>
    </article>`;

  function render() {
    const topic = select.value;
    const list = topic === 'all' ? all : all.filter((l) => l.topic === topic);
    let html = topic === 'all' ? introCard() : '';
    html += list.length ? list.map(letterCard).join('') : emptyCard(all.length ? 'No letters about this yet.<br>Could you write the first?' : 'The letterbox is waiting for its first letter.');
    track.innerHTML = html;
    track.scrollTo({ left: 0 });
    active = 0;
    updateActive();
  }

  const cards = () => [...track.children];

  function updateActive() {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, bestD = Infinity;
    cards().forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    active = best;
    cards().forEach((c, i) => c.classList.toggle('is-active', i === best));
    const letters = cards().filter((c) => !c.matches('[data-intro], .empty'));
    const idx = letters.indexOf(cards()[best]);
    countEl.textContent = !letters.length ? '' : idx < 0 ? `${letters.length} letters` : `${idx + 1} / ${letters.length}`;
    prev.disabled = best === 0;
    next.disabled = best >= cards().length - 1;
  }

  function goTo(i) {
    const c = cards()[Math.max(0, Math.min(i, cards().length - 1))];
    if (!c) return;
    track.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - track.clientWidth / 2, behavior: 'smooth' });
  }

  let raf;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateActive); }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(updateActive));
  prev.addEventListener('click', () => goTo(active - 1));
  next.addEventListener('click', () => goTo(active + 1));
  track.addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (c && !c.classList.contains('is-active')) goTo(cards().indexOf(c));
  });
  select.addEventListener('change', render);
  $('#shuffle').addEventListener('click', () => { all = shuffle(all); render(); goTo(select.value === 'all' ? 1 : 0); });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, dialog')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
  });

  (async () => {
    let letters;
    try {
      const res = await fetch('/api/letters', { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error();
      letters = (await res.json()).letters || [];
    } catch {
      letters = SAMPLE_LETTERS;
      $('#preview-note').hidden = false;
    }
    // number letters in the order they were published (API returns newest first)
    const n = letters.length;
    all = shuffle(letters.map((l, i) => ({ ...l, no: n - i })));
    render();
  })();
}

/* ============ write-a-letter modal (every page) ============ */
const sheet = document.createElement('dialog');
sheet.className = 'sheet';
sheet.setAttribute('aria-labelledby', 'write-title');
sheet.innerHTML = `
    <div class="sheet-inner">
    <div class="sheet-head label"><span>★ Write a letter</span><button class="close" data-close aria-label="Close"><svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" stroke-width="1.6"><path d="M2 2l10 10M12 2 2 12"/></svg></button></div>
    <form id="letter-form" novalidate>
      <h2 id="write-title">To a sister who needs it</h2>
      <p class="sub">Write the letter you wish someone had written to you. Every letter is read before it's shared.</p>

      <fieldset>
        <legend class="label">What's it about?</legend>
        <div class="topic-pick">${TOPICS.map((t) => `<button type="button" class="tag" data-topic="${t.id}" aria-pressed="false">${t.label}</button>`).join('')}</div>
      </fieldset>

      <div class="letter-pad">
        <p class="pad-greet">Dear endo sister,</p>
        <label class="sr-only" for="body">Your letter</label>
        <textarea id="body" name="body" maxlength="3000" required placeholder="Start writing…"></textarea>
        <div class="pad-foot">
          <label class="label" for="name">With love,</label>
          <input id="name" name="name" maxlength="40" autocomplete="off" placeholder="first name (optional)" />
        </div>
      </div>
      <div class="char label"><span id="char">0</span> / 3000</div>

      <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true" />

      <label class="agree">
        <input type="checkbox" id="agree" />
        <span>I've read the <a href="/guidelines.html" target="_blank">community guidelines</a>, and I'm happy for my letter to be shared anonymously.</span>
      </label>

      <button class="pill" type="submit">Send my letter</button>
      <p class="form-msg" role="status" id="letter-msg"></p>
    </form>
    <div class="thanks" hidden>
      <div class="big-star" aria-hidden="true">★</div>
      <h2>Thank you, sister.</h2>
      <p>Your letter is with us now. Once it's been read, it will join the others, ready for someone who needs it.</p>
      <button class="pill soft" data-close>Back to the letters</button>
    </div>
  </div>`;
document.body.appendChild(sheet);

const form = $('#letter-form', sheet);
const thanks = $('.thanks', sheet);
const msg = $('#letter-msg', sheet);
let topic = null;

function openSheet() {
  form.hidden = false; thanks.hidden = true; msg.textContent = '';
  sheet.showModal();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-write]')) { e.preventDefault(); openSheet(); }
  if (e.target.closest('[data-close]')) sheet.close();
});
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); }); // click backdrop
if (location.hash === '#write') openSheet();

$('.topic-pick', sheet).addEventListener('click', (e) => {
  const b = e.target.closest('[data-topic]');
  if (!b) return;
  topic = b.dataset.topic;
  sheet.querySelectorAll('.tag').forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
});
const body = $('#body', sheet);
body.addEventListener('input', () => { $('#char', sheet).textContent = body.value.length; });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = body.value.trim();
  if (!topic) return (msg.textContent = 'Please choose what your letter is about.');
  if (text.length < 40) return (msg.textContent = 'Your letter is a little short. Could you write a few more words?');
  if (!$('#agree', sheet).checked) return (msg.textContent = 'Please agree to the community guidelines first.');

  const btn = form.querySelector('[type=submit]');
  btn.disabled = true; msg.textContent = 'Sending…';
  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ body: text, topic, name: $('#name', sheet).value.trim(), website: form.website.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    form.reset(); topic = null; $('#char', sheet).textContent = '0';
    sheet.querySelectorAll('.tag').forEach((t) => t.setAttribute('aria-pressed', 'false'));
    form.hidden = true; thanks.hidden = false;
  } catch (err) {
    msg.textContent = failedFetch(err) ? "We couldn't send your letter just now. Please try again." : err.message;
  } finally {
    btn.disabled = false;
  }
});

/* ============ letters by email (about page) ============ */
const sub = $('#subscribe-form');
if (sub) {
  sub.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = $('.form-msg', sub);
    const btn = $('button', sub);
    btn.disabled = true;
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: sub.email.value.trim(), website: sub.website.value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      sub.reset();
      out.textContent = "You're on the list. Look out for a letter soon.";
    } catch (err) {
      out.textContent = failedFetch(err) ? "We couldn't sign you up just now. Please try again." : err.message;
    } finally {
      btn.disabled = false;
    }
  });
}
