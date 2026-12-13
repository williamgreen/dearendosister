# Dear Endo Sister

Letters from women who were dismissed. People with endometriosis write letters of support. Each one is reviewed by email, and approved letters appear on the site for others to flick through.

## How it works

```
visitor writes letter ──▶ /api/submit ──▶ stored as "pending" in Redis
                                      └──▶ email to moderator with [Approve] [Reject]
moderator taps Approve ──▶ confirm page ──▶ tap "Yes, approve" ──▶ letter moves to the public list
site loads ──▶ /api/letters ──▶ approved letters (cached ~60s)
```

- **No database server, no admin login, no npm dependencies.** It's a static site (`public/`) plus four small serverless functions (`api/`) on Vercel.
- **Storage:** Upstash Redis (free tier is plenty), called over HTTPS.
- **Email:** Resend (free tier: 3,000 emails/month), called over HTTPS.
- **Approve/reject links** carry an HMAC signature, so only someone with the email can act. The link opens a confirm page; the change happens on the tap there. That second tap stops email security scanners (which open every link in an email) from approving letters by accident.
- After approving, the confirmation page has a **Remove this letter** link in case she changes her mind later.
- **Spam protection:** a hidden honeypot field plus a limit of 5 letters per hour per visitor. IPs are only hashed for the rate limit and never stored with letters.
- **Mailing list:** sign-ups go into a Redis set called `subscribers`. Sending letters to the list isn't built yet (see below).

## Setup (about 15 minutes)

1. **Deploy to Vercel:** import this repo at vercel.com/new. No build settings needed; Vercel serves `public/` and turns `api/*.js` into functions.
2. **Add Redis:** in the Vercel project, go to Storage → Marketplace → **Upstash for Redis** → connect it to the project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
3. **Add Resend:** sign up at resend.com and create an API key. To send from your own address, verify the domain in Resend. Until then, emails come from `onboarding@resend.dev` and can only go to the email address the Resend account was created with. So create the Resend account with the moderator's email.
4. **Set environment variables** in Vercel → Settings → Environment Variables (see `.env.example`):
   - `MODERATOR_EMAIL`: where the review emails go
   - `RESEND_API_KEY`
   - `MODERATION_SECRET`: generate one with `openssl rand -base64 32`
   - `FROM_EMAIL` *(optional, once a domain is verified)*, e.g. `Dear Endo Sister <letters@yourdomain.com>`
   - `SITE_URL` *(optional)*, e.g. `https://dearendosister.com`
5. Redeploy, then write a test letter and check the inbox.

## Local development

- **Design only:** serve `public/` with any static server, e.g. `python3 -m http.server -d public`. Without the API, the letterbox shows sample letters with a "Preview mode" note. These never appear on the live site.
- **Full stack:** `npm i -g vercel`, `vercel link`, `vercel env pull .env.local`, `vercel dev`.

## Editing content

- **Pages:** `public/index.html` (the letters, plus Find help), `public/about.html` (founder's story, how it works, letters by email) and `public/guidelines.html`. The write-a-letter form is a pop-up built in `public/app.js`, so it's available on every page.
- **About story:** placeholder text marked with a `TODO` in `about.html`, ready for the founder's own words.
- **Topics:** defined in `public/app.js` (`TOPICS`) and `api/_lib.js` (`TOPIC_IDS` / `TOPIC_LABELS`). Keep the ids in sync.
- **Brand:** colours and fonts are CSS variables at the top of `public/styles.css`. Palette: Chilli `#AA0003`, Hot Rose `#FFA1C2`, Ballet Slipper `#FFD6DE`, Lemon `#FFF3B2`, on cream `#FBF3EE`. Pastels: Peach `#FAD2C4`, Sky `#D4E9F3`, Mint `#D8EEDF`. Type: Bricolage Grotesque throughout (condensed for headings, normal width for text). Swap the wordmark for the hand-lettered logo once it's final.
- **Support numbers** are UK-focused (999, Samaritans, Shout, NHS 111, Endometriosis UK, Mind). Check they're current before launch.

## Not built yet / ideas

- Sending letters to the mailing list (e.g. a weekly cron that emails one random letter via Resend, with an unsubscribe link). Needs a privacy notice before collecting emails.
- Share a single letter by link (`/#letter-<id>`).
- Export or delete subscribers (for now, use the Upstash console).
