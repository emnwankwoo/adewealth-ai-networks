# Adewealth AI Networks

Personal brand site for Adewealth AI Networks: agentic coding on YouTube, and agentic workflow installs for small businesses.

A single static page (`public/index.html`) served by a Cloudflare Worker (`src/worker.js`), which also receives the "Request an audit" form at `POST /api/audit` and saves it to Supabase.

## Project layout

```
public/index.html          the whole site (HTML, CSS, JS in one file)
src/worker.js              serves the site + handles /api/audit
wrangler.jsonc             Cloudflare Worker config
supabase/audit_requests.sql  table for form submissions
```

## Deploy on Cloudflare (from GitHub)

1. In the Cloudflare dashboard: **Workers & Pages → Create → Import a repository**, pick this repo.
2. Leave the build command empty. The deploy command is `npx wrangler deploy`.
3. After the first deploy, add the two secrets under **Settings → Variables and Secrets**:
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY` (type: Secret)
4. Optional: **Settings → Domains & Routes** to attach your own domain.

Every push to `main` redeploys automatically.

## Set up Supabase

1. Create a project (or use an existing one).
2. Run `supabase/audit_requests.sql` in the SQL editor.
3. Copy the project URL and a **secret** key from **Project Settings → API Keys** into the Worker secrets above.

New audit requests then appear in **Table Editor → audit_requests**.

## Run locally

```bash
npx wrangler dev
```

Put local secrets in a `.dev.vars` file (already git-ignored):

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SECRET_KEY=sb_secret_xxxx
```

## Before launch

- Replace the social links in the `CONFIG` block near the top of the script in `public/index.html`.
- Replace the illustrative metrics, case studies and video titles, and remove the placeholder note in the proof section.
