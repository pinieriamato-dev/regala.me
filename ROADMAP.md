# regala.me — Roadmap

> Single source of truth for what's next. Feature PRs don't touch this file; it's updated in its own ROADMAP-only PR after merges.
> **Owner:** `Claude` = code change Claude can do in a session · `Gian` = needs dashboard/account access.
> **Status:** `todo` · `doing` · `blocked` · `done`
> Focus: **web (mobile-first)**. Native app is paused.

Last updated: 2026-12-31 (after #62 merged)

---

## Now — trust & core-loop bugs

| # | Item | Why | Owner | Status |
|---|---|---|---|---|
| N1 | **Enforce surprise mode server-side.** Don't send claimer names/claimed state to the owner when `is_surprise`. Hide the claimed count on the dashboard and claimed badges on the owner's public view. | Today the owner sees "1 RECLAMADOS", "✓ RECLAMADO Mate imperial", and names are in the HTML. Breaks the core promise. Since #59 there is no surprise mode: every list hides from its owner what was taken. | Claude | done |
| N2 | **Undo / release a claim.** Gifter "deshacer" (token in localStorage), owner "liberar" button. | Mistakes currently need a manual DB edit. SQL (`docs/sql/2026-10-19-claim-release.sql`) applied 2026-10-19. Claims made before that have no token, so only the owner can release them. Since #59 the owner can no longer release a claim: it would tell them it was taken. | Claude | done |
| N3 | **Claim abuse protection.** Rate limit per IP + per list on `claimItem`, length/charset checks on names. | A script can claim a whole list in seconds. Per-IP limit is in-memory per instance (best-effort); per-list limit (10/min) is checked in the DB. | Claude | done |
| N4 | **`link_only` lists done right.** Correct label (not "LISTA PÚBLICA"), `noindex`, random slug suffix. | Today they're labelled public, indexable and the slug is guessable. New slugs get a random suffix; existing lists keep their slug so shared links don't break. | Claude | done |
| N5 | **Transactional merge.** Single Postgres function (RPC), plus success feedback and a redirect. | Partial failure can delete items; no feedback after merging. Done without SQL: items move in one atomic UPDATE and the source is only deleted once verified empty. | Claude | done |
| N6 | **Move Vercel functions to `gru1` (São Paulo).** | DB is in sa-east-1; every page makes several US↔BR round trips. | Claude | done |
| N7 | **Item delete confirmation / undo.** | Deleting is instant and irreversible. | Claude | done |

## Now — needs Gian (≈15 min total)

| # | Item | Why | Owner | Status |
|---|---|---|---|---|
| G1 | **Enable Vercel Web Analytics** (Project → Analytics → Enable). | Zero visibility on traffic today. | Gian | todo |
| G2 | **Custom SMTP (Resend) + Spanish email templates** in Supabase Auth. Use `token_hash` links: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email`. | Default mailer is English, sent from supabase.io, and rate-limited to a few emails/hour. PKCE links fail cross-device. | Gian (+Claude writes templates) | done |
| G3 | **Grant SQL access to the Supabase connector.** | Needed for P1, RLS audit and real metrics. | Gian | todo |
| G4 | **Mercado Libre app scopes.** Check the ML Developers app; listing links only get a slug title, with no price or image. | Product-link extraction is the main differentiator. | Gian | todo |
| G5 | **Real testimonials for the landing.** Send 2–3 real quotes from people who used regala.me (with first name and city, and their OK). Claude adds them back to the landing as a section. | Replaces the invented quotes removed in X4. Nothing fake goes back on the page. | Gian | todo |
| G6 | **Try #59 signed in.** Sign in, upload a photo, paste a real store link, and open a list on two phones to see a gift get wrapped live. | Automated browsers can't pass the captcha, so these were only tested on a local copy. | Gian | todo |
| G7 | **Check that the birthday mails go out.** `app.regala.me` verified in Resend; look at the Resend log after a friend's birthday comes within 10 days. | No real mail was sent while building it. | Gian | todo |
| G8 | **Contact mail for `/privacidad`.** Say which address to publish. | The page has no way to write to us. | Gian | todo |
| G9 | **Share a product from the Mercado Libre app** to the installed regala.me on an Android phone. | It couldn't be tried on a real phone. | Gian | todo |

## Next — growth (Navidad window: launch by ~Nov 15)

| # | Item | Why | Owner | Status |
|---|---|---|---|---|
| X1 | **Amigo invisible.** Create a group, invite via link, draw names, each participant gets their own regala.me list. Merged in #18; SQL run and confirmed. | Proven demand (Elfster). Every participant becomes a list creator, giving a December acquisition spike. | Claude | done |
| X2 | **Product analytics** (PostHog). Events: `list_created`, `item_added`, `link_extracted`, `list_shared`, `list_viewed`, `item_claimed`, `signup_from_gifter_footer`. | Measure the viral loop (gifter → creator). | Claude | done |
| X3 | **Branded OG image.** Archivo Black, bigger title, item count, owner name. | It's the WhatsApp card, the main acquisition surface. | Claude | done |
| X4 | **Landing page cleanup.** Invented testimonials removed (real quotes pending, see G5); "GRATIS" removed from the landing CTAs; each occasion tile has its own line. | Trust, and the "never promise free forever" rule. | Claude + Gian (quotes) | done |
| X5 | **Owner notification on claim** (email; respect surprise mode). | Retention + "magic moment". Removed in #59: the owner never learns that a gift was chosen. | Claude (after G2) | done |
| X6 | **Realtime claimed state** on the gifter page (Supabase Realtime). Merged in #16; live. | Avoids two people buying the same gift. | Claude | done |

## Later

| # | Item | Notes |
|---|---|---|
| L1 | Mercado Libre affiliate links on "Comprar" | Main monetization. Needs ML Afiliados approval + monotributo. `store_clicked` (#61) shows how many people tap it. |
| L2 | Collect the money of a shared gift via Mercado Pago | Sharing itself shipped in #59: people join by name and settle on their own. |
| L3 | Premium for event lists (wedding / quinceañera / baby shower) | The general list stays outside of it; lists for an occasion are the paid extra. Cover, invitation + QR, RSVP, custom URL. Nothing is charged or announced yet. |
| L4 | Item image upload + drag reorder | |
| L5 | PWA (manifest + install prompt) | App-like without stores. |
| L6 | SEO landing pages per occasion/country + comparison pages | milistita.com is already doing this. |

## Engineering hygiene

| # | Item | Owner | Status |
|---|---|---|---|
| H1 | GitHub Actions CI: typecheck + shared tests on every PR | Claude | done |
| H2 | Turn the Oct-2026 Playwright E2E run into a repeatable script (runs against a preview) | Claude | todo |
| H3 | Generated Supabase types (`supabase gen types`) so schema drift fails typecheck | Claude (needs G3) | todo |
| H4 | ESLint config (`next lint` currently prompts for setup) | Claude | todo |
| H5 | Fix `shared/types.ts` (`is_public` → `privacy_level`; Profile missing `bio`/`birthday`) | Claude | done |
| H6 | Gitignore `apps/web/tsconfig.tsbuildinfo` (changes on every typecheck) | Claude | done |

---

## Done

| Date | What | PR |
|---|---|---|
| 2026-12-31 | Gift ideas (`/ideas` and on an empty list), opening the gifts after the day, birthday mails, amigo invisible without an account, sharing from store apps, `/privacidad`. Three migrations | #62 |
| 2026-12-31 | The viral loop measured from visit to sign-up, errors reported to PostHog, canonicals, structured data and `llms.txt` | #61 |
| 2026-12-31 | "Papel de regalo" redesign, live store prices, reliable saves, general list + friends, owner never sees what was taken, shared gifts with a set number of people. Three migrations applied | #59 |
| 2026-10-19 | SSRF guard: pin the resolved IP so the fetch can't re-resolve DNS (L8 part 3) | #26 |
| 2026-10-19 | SSRF guard: full link-local range and IPv4-mapped IPv6 (L8 part 2, delta on #17) | #23 |
| 2026-10-19 | Item photo upload and drag reorder (L4) | #22 |
| 2026-10-19 | Per-occasion SEO landing pages (L6) | #21 |
| 2026-10-19 | Installable PWA: manifest, generated icons and install button (L5) | #19 |
| 2026-10-19 | Amigo invisible (X1), SQL applied | #18 |
| 2026-10-19 | Server-side PostHog product analytics (X2), with PostHog env vars set | #15 |
| 2026-10-19 | Profile name from the signup name, not the email (P1). Trigger applied by Gian and verified live | #12 |
| 2026-10-19 | Realtime claimed state on the gifter page (X6). `claims` in the realtime publication, anon revoke applied | #16 |
| 2026-10-19 | Owner email on claim (X5) and Resend SMTP for auth and claim emails (G2) | #25 |
| 2026-10-19 | Branded OG image (X3) | #14 |
| 2026-10-19 | Landing page cleanup (X4) | #13 |
| 2026-10-19 | Later: currency-aware price grouping (L7), avatar magic-byte check + stale file cleanup (L9), SSRF ranges + IPv4-mapped IPv6 (L8 part 1) | #17 |
| 2026-10-19 | Hygiene: GitHub Actions CI (typecheck + shared tests), shared types fixed (`is_public` removed, Profile `bio`/`birthday`), tsbuildinfo untracked | #11 |
| 2026-10-19 | Trust bugs: surprise mode enforced server-side (N1), claim rate limits + name checks (N3), `link_only` label/noindex/random slugs (N4), safe merge with feedback (N5), functions in `gru1` (N6), delete confirmation (N7); claim undo/release (N2, SQL applied by Gian) | #9 |
| 2026-10-19 | Email signup/login blocked on prod (captcha key missing from build); `+` usernames 404; OG image 500; ML listing links 500; duplicate lists on repeated taps; price rounding on edit; cross-device confirm message; mobile horizontal overflow | #7 |
| 2026-10-19 | Supabase captcha re-enabled and E2E test user deleted | — (Gian) |
| ≤ 2026-06 | OG image, post-claim nudge, `/{username}` profile page, avatar upload, merge, surprise toggle, privacy levels, ML extraction | #1–#6 |
