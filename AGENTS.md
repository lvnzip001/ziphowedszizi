# Agent instructions — WeddingSite

Project: `C:\WeddingSite` — Zipho & Zizi wedding (25 March 2027). Live site: https://ziphowedszizi.vercel.app

## RSVP backend (live)

RSVP is implemented with Supabase, not FormSubmit.

- **Skill**: `.cursor/skills/supabase-rsvp/SKILL.md`
- **Couple desk (RSVP list)**: https://ziphowedszizi.vercel.app/rsvp-desk.html — password checked server-side (`RSVP_DESK_PASSWORD`, default `1993zl`). Not in guest nav; `noindex`.
- **Local test**: `npm run serve` then http://127.0.0.1:4175/rsvp.html and http://127.0.0.1:4175/rsvp-desk.html
- **API tests**: `npm run test:rsvp`
- **Deploy**: push to Vercel; `vercel.json` rewrites `/api/rsvp` to Edge Function `wedding-rsvp`

After schema changes: apply migration and redeploy the function if needed. Summarize changes for the user.

## Conventions

- Static HTML/CSS/vanilla JS (`assets/css/main.css`, `assets/js/main.js`).
- RSVP submit module: `assets/js/rsvp.mjs` (ES module).
- PowerShell: use `;` not `&&`.
- Do not commit `.env` or service-role keys.