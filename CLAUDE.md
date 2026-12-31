# regala.me — Claude Instructions

> Gift coordination app for LATAM. Shareable wishlists where anyone can claim items without creating an account.
> Tagline: *"Tu lista de regalos, sin dramas."*

---

## 1. Repository Structure

```
regala.me/                          ← monorepo root (Turborepo + pnpm)
├── apps/
│   ├── web/                        ← Next.js 15 App Router (Vercel)
│   └── mobile/                     ← Expo 52 + React Native 0.76.9 (EAS)
├── packages/
│   └── shared/                     ← TypeScript types + shared utilities
├── turbo.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## 2. Tech Stack

| Layer | Web | Mobile |
|---|---|---|
| Framework | Next.js 15 App Router | Expo 52 + Expo Router v4 |
| Language | TypeScript (strict) | TypeScript (strict) |
| Styling | Tailwind 3 + custom CSS (`app/globals.css`) | React Native StyleSheet |
| Backend | Supabase (same project both apps) | Supabase |
| Auth storage | Cookies via `@supabase/ssr` | AsyncStorage |
| Package manager | pnpm (workspaces) | pnpm |
| Build orchestrator | Turborepo | Turborepo |

### Key dependencies
- `@supabase/supabase-js@^2.47.0` — DB + auth client
- `@supabase/ssr@^0.5.0` — web-only, cookie-based session management
- `expo-router@~4.0.0` — file-based routing on mobile
- `shared` (workspace) — imported as `import { ... } from 'shared'` in both apps

---

## 3. Supabase Project

- **Project ID**: `esyybmnwalscpnzfeowh`
- **Region**: sa-east-1 (São Paulo)
- **Org**: Piniei Amato Devs ($10/mo Pro plan)
- **URL**: `https://esyybmnwalscpnzfeowh.supabase.co`

### Schema

```sql
-- Auto-created on signup via trigger
profiles (id PK, username UNIQUE, display_name, bio, birthday, avatar_url, created_at,
  interests TEXT[])               -- ids from lib/ideas.ts
-- profile_contacts.birthday_mails: false = no mails about friends' birthdays. No row = yes

wishlists (
  id PK, owner_id → profiles.id, title, slug,
  occasion TEXT nullable,         -- 'birthday'|'baby_shower'|'wedding'|'quinceañera'|'graduation'|'other'
  occasion_date DATE nullable,
  recipient_name TEXT nullable,
  is_surprise BOOL default false, -- unused: every list hides from its owner what was taken
  currency TEXT default 'ARS',    -- ARS|BRL|MXN|CLP|COP|UYU|PEN|USD
  privacy_level TEXT default 'public',  -- 'public'|'link_only'|'private' (is_public column was dropped)
  paper TEXT nullable,            -- wrapping paper id (PAPERS in shared); null = follows the occasion
  created_at TIMESTAMPTZ
)

items (
  id PK, wishlist_id → wishlists.id, title, description nullable,
  price NUMERIC nullable, image_url nullable, url nullable,
  priority INT,                   -- 3="lo que más quiere", anything else is a normal gift (`isFavourite`)
  sort_order INT, created_at TIMESTAMPTZ,
  live_price NUMERIC nullable,    -- what the store charges now; `price` stays as the owner typed it
  live_price_at, live_price_checked_at TIMESTAMPTZ nullable  -- a trigger clears the three when url changes
  opened_at TIMESTAMPTZ nullable  -- the owner opened it after the day: it leaves the list for everyone
)

claims (
  id PK, item_id → items.id,
  claimer_name TEXT NOT NULL,     -- no account required
  claimer_phone TEXT nullable,    -- unused
  is_group_gift BOOL,             -- one row per person sharing it
  group_closed BOOL,              -- "Ya estamos todos": the gift counts as taken
  group_size INT nullable,        -- how many share it, set by whoever starts; the trigger closes the group when they're all in
  contribution_amount NUMERIC nullable, -- unused since shared gifts stopped tracking amounts
  release_token_hash TEXT nullable, -- sha256 of the gifter's undo token (docs/sql/2026-10-19-claim-release.sql)
  created_at TIMESTAMPTZ
)
-- Nobody can SELECT claims (20261231120000_hidden_claims_shared_gifts.sql). Reads go through SECURITY DEFINER RPCs:
-- gift_states(ids) taken + names of who is looking for company and the size, empty for the owner; gift_group(id, token) names for members;
-- set_gift_group_closed, release_claim(id, token). The check_claim trigger holds the rules for every insert.
```

### RLS policies (important — not verified against the live DB)
The descriptions below are from initial setup. The code expects more than they say, and it works in
production, so the live policies are probably broader. Verify with SQL before relying on either.
- `wishlists`: Owners can CRUD their own. The gifter page reads lists with `privacy_level in ('public','link_only')` anonymously; `private` lists 404 (verified E2E).
- `items`: Owners can CRUD via their wishlist. Anyone can SELECT items of a visible list.
- `claims`: Anyone can INSERT (no auth required — gifters just enter their name). Nobody reads rows, except `anon`
  the `id` and `item_id` that Realtime needs. A second claim on the same item is rejected
  ("¡Ya alguien lo reclamó!", verified E2E).

### Profiles trigger
A DB trigger creates `profiles` on signup. It derives `username` (e.g. `luislarrionda03261900-cccb`)
and `display_name` from the **email local part**, ignoring the name typed at signup
(`user_metadata.display_name`). Usernames can contain `+` (email aliases) — see "Route params" in §7.

### Migrations
New schema changes go in `supabase/migrations/<timestamp>_<name>.sql`. The Supabase GitHub integration (dashboard: Project Settings → Integrations → GitHub)
applies that folder to production when a change lands on `main`, so nobody applies them by hand. `supabase/config.toml` is what the integration reads.
Migrations must be safe to re-run (`if not exists`, `drop ... if exists`). Don't enable the integration and a GitHub Action that both push migrations.
Older scripts in `docs/sql/` were applied by hand before this and are not replayed.
As of Oct 2026 the Supabase MCP connector in Claude sessions is denied SQL/advisor access — ask the user to grant it, or hand them the SQL to run.

### Auth settings (Supabase dashboard)
- **hCaptcha is enforced by Supabase Auth itself** (Attack Protection), not only by the app. Signup/login/reset
  without a valid token fail with `captcha protection: request disallowed`. Automated browsers can't pass it —
  for E2E, the user temporarily disables it in the dashboard, or you reuse an existing session cookie.
- **Email uses Supabase's default mailer**: English template, sender `noreply@mail.app.supabase.io`, rate-limited
  to a few emails/hour. Links are PKCE (`?code=`), which only completes in the browser that started the flow.
  `/auth/callback` also supports `token_hash` links — switching the templates to those fixes cross-device confirmation.

### Supabase Storage
Bucket `avatars` (public read, owner-scoped upload policies) backs `POST /api/upload-avatar`.
Must exist with upload policies configured — not created via migration, set up manually in the dashboard.

---

## 4. Environment Variables

### Web — `apps/web/.env.local`
```
SUPABASE_URL=https://esyybmnwalscpnzfeowh.supabase.co
SUPABASE_PUBLISHABLE_KEY=<publishable key>
NEXT_PUBLIC_SITE_URL=https://regala.me        # optional, defaults to https://regala.me
ML_CLIENT_ID=<optional — Mercado Libre client-credentials OAuth for /api/extract-product>
ML_CLIENT_SECRET=<optional — see above>
HCAPTCHA_SITE_KEY=<optional — gates signup/signin/reset forms; captcha is skipped entirely if unset>
POSTHOG_KEY=<optional — server-side product analytics (lib/analytics.ts); events are skipped if unset>
POSTHOG_HOST=<optional — defaults to https://us.i.posthog.com; use the EU host for an EU project>
SUPABASE_SERVICE_ROLE_KEY=<optional — server-only; live prices and birthday mails need it>
RESEND_API_KEY=<optional — birthday mails; sent from app.regala.me>
CRON_SECRET=<optional — Vercel sends it to the cron; without it the route only works 13–15 UTC>
```

### Mobile — `apps/mobile/.env`
```
EXPO_PUBLIC_SUPABASE_URL=https://esyybmnwalscpnzfeowh.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

### Turborepo strict env mode (gotcha — this broke prod login once)
Turbo 2 strips env vars that aren't declared in `turbo.json` from the build. **Every new server env var must be
added to `tasks.build.env` in `turbo.json`**, or statically prerendered pages will bake in `undefined`.
(`NEXT_PUBLIC_*` vars pass through automatically.) Pages that must read runtime env should also be
`export const dynamic = 'force-dynamic'` — see `app/auth/page.tsx`.

> **NEVER commit `.env` files.** If the env files are missing, the user must create them manually — the tool sandbox blocks writing `.env*` files.
> Use `printf '...\n' > /x/path/.env` (bash, NOT PowerShell backtick syntax which causes wrapping).

---

## 5. Development Commands

```bash
# From monorepo root
pnpm install                    # install all workspaces
pnpm dev:web                    # Next.js on :3000 (pinned in apps/web/package.json)
pnpm dev:mobile                 # Expo Metro bundler on :8081
pnpm build                      # build all apps
pnpm typecheck                  # typecheck all apps
pnpm --filter web typecheck     # typecheck one app
pnpm --filter mobile typecheck
```

### Dev server port note
Port 3000 is pinned in the `dev` script. `apps/web/app/auth/actions.ts` still falls back to
`http://localhost:3001` as a default `NEXT_PUBLIC_SITE_URL` when that env var is unset — this is
now inconsistent with the pinned port; check before relying on the fallback in local dev.

### Mobile bundler issue (Windows)
On Windows without Watchman, Metro's FallbackWatcher sometimes tries to watch temporary `expo-splash-screen_tmp_XXXXX` directories that don't exist. Fix: `apps/mobile/metro.config.js` already has a `blockList` for these. If issues persist, run `npx expo start --clear` directly from `apps/mobile/`.

---

## 6. shared Package

Import as `import { ... } from 'shared'` from anywhere in the monorepo.

### Types
```typescript
OccasionId     // 'birthday'|'baby_shower'|'wedding'|'quinceañera'|'graduation'|'other'
Currency       // 'ARS'|'BRL'|'MXN'|'CLP'|'COP'|'UYU'|'PEN'|'USD'
Priority       // 1|2|3
Profile, Wishlist, Item, Claim   // full DB row types
```

### Constants & functions
```typescript
OCCASIONS      // [{ id, label, emoji }] — Spanish labels
CURRENCIES     // string[] of currency codes
occasionEmoji(id)     // → emoji string, defaults to '🎁'
daysUntil(dateStr)    // → 'en X días' | '¡Hoy!' | null (occasionEmoji and daysUntil: mobile only)
paperFor(list)        // → the list's paper, or the one of its occasion
sortGifts(items)      // → favourites first, then sort_order. The order every screen uses
publicTitle(title, owner) // → "Mi cumple" + Ana = "El cumple de Ana"
personQuery(raw), matchesPerson(query, person), daysToBirthday(date, today) // people search and friends' birthdays
createSlug(title)     // → kebab-case + base36 timestamp (unique)
```

---

## 7. Web App — Key Conventions

### Supabase clients
- **Server (only client in use):** `import { createServerSupabase } from '@/lib/supabase/server'`
  - It's `async` — always `await createServerSupabase()`.
  - Uses `cookies()` from `next/headers` (also async in Next.js 15).
  - All Supabase calls go through Server Actions or Server Components — no browser client exists.

### Server Actions
All mutations go through Server Actions in `app/dashboard/actions.ts`. Forms call them with `useFormAction`
(`lib/use-form-action.ts`), not `<form action>`: it keeps what was typed after an error and turns a lost connection
into a message. Those actions have `(prevState, formData)` signatures. Outside a form, catch and show `NO_CONNECTION`:
- `createWishlist(prevState, formData)` → insert + returns `{ redirectTo }`
- `deleteWishlist(id)` → delete + redirect to `/dashboard`
- `addItem(listId, formData)` / `editItem(itemId, listId, formData)` / `deleteItem(itemId, listId)`
- `updateProfile(prevState, formData)` → display_name/bio/birthday/avatar_url
- `updateWishlist(listId, formData)` → name, date and privacy together ("Ajustes")
- Friends live in `app/dashboard/amigos/actions.ts`: `searchPeople`, `sendFriendRequest`, `acceptFriendRequest`, `removeFriendship`
- `updatePrivacy(listId, privacyLevel)`, `updatePaper(listId, paper)`
- `mergeWishlists(sourceId, targetId)` → moves all items in one UPDATE, renumbers them after the target's,
  deletes the source only once it's verified empty, then redirects to `/dashboard/{target}?merged=1`.

`addItem`/`editItem` normalize LATAM-formatted price strings (e.g. `"66.500"` vs `"66,5"` vs
`"1.234,56"`) via locale-aware separator detection before parsing — see `addItemSchema` in
`actions.ts` if touching price handling.

All actions call `revalidatePath()` after mutations. Client components that call one must also call `settle()` from
`useSettle()` (`lib/use-settle.ts`) in a component that stays mounted: without it the saved change sometimes
doesn't show until the next tap.

### Route params (Next.js 15)
Params are **Promises** in Next.js 15 App Router. Always await:
```typescript
type Props = { params: Promise<{ id: string }> }
export default async function Page({ params }: Props) {
  const { id } = await params
}
```
Dynamic params arrive **still percent-encoded** (`ana+x` → `"ana%2Bx"`). Any param used in a DB lookup
(usernames especially) must go through `decodeParam()` from `@/lib/params`.

### Auth middleware
`apps/web/middleware.ts` handles redirects:
- `/dashboard/*` → requires auth, else redirect to `/auth`
- `/auth` → if already authed, redirect to `/dashboard`

### TypeScript gotchas
- `cookies()` from `next/headers` returns `Promise` — always `await` it.
- `EventTarget & HTMLInputElement` issue in TS 5.9 — use `(e.target as HTMLInputElement).value`.
- `tsconfig.base.json` must include `"lib": ["ES2022", "dom", "dom.iterable"]` for browser types.

### One general list, the rest are extras
- Every account has one general list, "Mi lista" (`wishlists.is_default`, created by a DB trigger). `/dashboard` is that list, open to edit;
  `/dashboard/<its id>` redirects there. Lists for an occasion sit below it and use `/dashboard/[id]`. The plan is to charge for those later: nothing is charged or announced yet.
- `/{username}` shows the gifts of "Mi lista" (public, or `friends` for accepted friends), then the other lists. It's the link people share and the one
  they invite with. Build list links with `listPath()` from `@/lib/site`.
- Friends: `FriendButton` handles every state. Requests are never auto-accepted. The dot on "Amigos" in `AppBar` is the only notice of a request.

---

## 8. Design System (Web)

**"Papel de regalo"**: a list is a wrapped gift. The wrapping paper is the only decoration; the rest is a white page,
one font and real photos. All custom CSS lives in `apps/web/app/globals.css`, tokens at the top.

- **Paper**: 8 patterns (`PAPERS` in shared). The art is code: `lib/paper-art.ts` draws the SVG tiles, `/papel/<id>.svg`
  serves them, and `opengraph-image` and the icons reuse them. In a page: `className="paper p-flores"`.
- **Wrapping means taken**: `<Wrapped>` covers the photo of a gift somebody chose. Don't use it on a free gift.
  It also stands for a whole list (`ListTile`) and for the secret Santa reveal.
- **Type**: Gabarito for everything. Four sizes: `.t-hero` (landing only), `.t-title`, `.t-sub`, body. Sentence case.
- **Colour**: `--ink` text and main button, `--muted` secondary text, `--tint` behind photos, `--danger` only to delete.
  Colour comes from the paper and the photos. White tags sit on the ribbon cross.
- **Buttons**: `.btn` (one per view), `.btn is-quiet`, `.text-btn` for the rest. Tap targets are at least 44px.
- **Sheets**: `<Sheet>` (native `<dialog>`) for a gift, settings and sharing. `ConfirmButton` asks before deleting.
- **Don't add**: emoji, uppercase labels, badges, counters, cards inside cards, shadows, gradients, tilted elements,
  text that repeats what the screen already shows.
- `experimental.viewTransition` stays off: React lost taps made while a list was saving.

---

## 9. Mobile App — Key Conventions

### Design tokens
All colors in `apps/mobile/constants/colors.ts`. The mobile app uses a **different palette** from the web (warm coral `#E85D4A` primary, cream `#FDF6EC` background) — the mobile design predates the web redesigns and has not been updated yet.

### Navigation
- Expo Router file-based: `app/(tabs)/index.tsx` = tabs root
- Modals: `create-list.tsx`, `add-item.tsx`, `share.tsx` — presented as stack modals
- Auth guard: `app/_layout.tsx` handles all redirects via `useAuth` hook

### Supabase on mobile
```typescript
import { supabase } from '@/lib/supabase'
// AsyncStorage-backed, auto-refreshes tokens
```

### Sort order for items
Mobile's `add-item.tsx` uses `Date.now()` for `sort_order`. Web's `addItem()` server action uses numeric increment from the DB max. They're inconsistent, and `Date.now()` (~1.7e12) overflows a Postgres `int4` — if `sort_order` is `INT`, mobile item inserts fail. Fix before reviving mobile.

---

## 10. Public Gifter View

URLs: `regala.me/{username}` (the general list) and `regala.me/{username}/{slug}` (any list). Both render `gift-list.tsx`

- **Server component**, `revalidate = 0` (always fresh)
- Shows lists with `privacy_level` `public` or `link_only`, and `friends` to accepted friends; `private` shows the not-found page
- Claims go through the `claimItem` server action (`app/[username]/[slug]/actions.ts`), from the gift's sheet (`gift-sheet.tsx`): name → "Lo regalo yo", or "busco con quién" to share it
- `/ejemplo` is the same page with sample gifts (`lib/example.ts`) and nothing sent to the server
- OG image: `opengraph-image.tsx` (Satori — every `<div>` with more than one child needs `display: flex`, or it 500s)
- **Before the day, the owner never finds out what they're getting**: not in the dashboard, their own gifter view, link previews, emails,
  error messages or the API. Don't add anything for the owner that depends on `claims`. The only way out is `gifts_to_open()` (`lib/open-gifts.ts`, `/dashboard/[id]/abrir`): the database answers once
  the date (or the birthday, for "Mi lista") has passed, and moving the date opens nothing for a week. Signed out, they are one more
  visitor: they see what's wrapped, not who, and the names of people still looking for company
- Shared gifts (`gift-group.tsx`, `joinGift`): someone starts, the tile says "Caro busca con quién compartirlo", others join.
  Whoever starts says how many they'll be (2–20): it closes by itself when they're all in, or earlier with "Ya estamos todos".
  Only a name is asked: no phone (the user rejected it). Once complete, the names are only for members, who prove it with their undo token. `?regalo=<itemId>` opens a gift
- `claimItem` validates names (2–60 chars, a letter, no links/markup) and rate-limits: per IP in memory
  (best-effort), per list in the `check_claim` trigger (10/min). Gifters get an undo token in localStorage (`regalame:claim:<itemId>`)
- `link_only` lists: `noindex`, excluded from sitemap/profile; `createSlug` uses a random suffix
- No auth required for gifters — just `claimer_name` is collected
- Footer on every public view: "¿Se viene el tuyo? Hacé tu lista en regala.me"

- **Amigo invisible**: only whoever organizes needs an account. A guest gets `/sorteo/[token]`; the table keeps the token's sha256
- **Ideas** (`lib/ideas.ts`): picked by hand, no prices. Used in `/ideas`, on an empty "Mi lista" and behind "Dame ideas"
- **Birthday mails**: `/api/cron/cumples`, daily from `vercel.json`, through Resend. `birthday_mails_sent` keeps it to one per friend and year.
  Stopping them: `/baja` with a signed link, or the profile
- `/privacidad` lists every piece of data and every service: update it in the same PR that adds one
- Sharing a product to the installed app (Android) opens `/dashboard?link=…` (`share_target` in `app/manifest.ts`)

---

## 11. URL Product Extraction

Endpoint: `GET /api/extract-product?url=<encoded-url>`

The route is a thin wrapper over `fetchProduct()` in `apps/web/lib/product.ts` (network, SSRF guard, Mercado Libre).
Parsing is pure and tested: `parseProductPage()` in `packages/shared/src/product-html.ts`.
Generic path: fetches the URL server-side (Googlebot UA, 8s timeout, 1MB limit: Carrefour, Jumbo and Easy put
the product past the first 200KB). The price comes from the meta tag first and JSON-LD second, because Jumbo's
JSON-LD carries the 2x1 price. `price_trusted` is false when it was only guessed from the page text.

**Live prices** (`apps/web/lib/live-prices.ts`): after a list is viewed, `after()` re-reads up to 5 stores whose
price is older than 24h and saves `items.live_price`. Always show prices through `currentPrice()`/`livePrice()`
from `shared`: they drop a reading older than 10 days or too far from what the owner typed. Needs
`SUPABASE_SERVICE_ROLE_KEY`; without it nothing refreshes and the typed price is shown.

**SSRF guard (do not remove)**: resolves the hostname via DNS first and blocks private/loopback/
link-local ranges post-resolution, and re-checks every redirect hop. DNS failures are treated as blocked.
Known gaps: the check and the fetch resolve DNS separately (so rebinding isn't fully prevented). IPv4-mapped IPv6,
100.64/10, 198.18/15, multicast and reserved (224/4+) are blocked since L8.

**Mercado Libre special-case**: ML hosts (`mercadolibre.*`, `mercadopago.*`, `mercadoshops.*`) go
through the ML API instead of HTML scraping — catalog pages (`/p/MLAXXX`) are geo-blocked from Vercel
IPs and require an OAuth token. If `ML_CLIENT_ID`/`ML_CLIENT_SECRET` are set, a client-credentials
token (cached module-level, ~6h TTL) is used to call `/products/{id}` (catalog) and `/items/{id}`
(listings — ML now returns 403 for anonymous `/items` calls). If the API fails, both fall back to a
slug-derived title only (no price/image). As of Oct 2026, listing links (`articulo.mercadolibre…/MLA-…`)
still only get the slug title — the token is likely missing a scope; check the ML app.

Returns `{ title, description, image_url, price, currency, price_trusted, url }`. A price in another currency
is not filled in. Used by `add-item-form.tsx` to pre-fill
item fields.

---

## 11b. Analytics & search

**PostHog over HTTP** (`lib/posthog.ts`), no SDK and no script in the browser. Silent without `POSTHOG_KEY`; previews don't have it.
- Signed in: `trackEvent(event, userId, props)`. No account: `await trackVisitor(event, props)`, a hash that changes daily, no cookie, bots left out.
- What only the browser sees goes through `<PageView>` / `beacon()` → `POST /api/t`, which accepts fixed shapes only. A new page needs its name in that schema.
- Never send names, mails, usernames, list titles or full links. `scrub()` cleans error texts.
- **The viral loop**: `list_viewed` → `item_claimed` → `signup_viewed` → `signup_sent` (source `lista`) → `signed_up` (source `lista`).
  Build every sign-up link with `signupHref(source)`: it carries `?from=`, kept in the `regalame_from` cookie until the account is confirmed.
- Also: `store_clicked`, `claim_failed`, `gift_released`, `gift_group_started/joined`, `link_extracted`/`link_failed` (by store), `list_created`,
  `item_added` (`from_idea`), `interests_saved`, `gift_opened`, `list_shared`, `friend_requested/accepted`, `draw_created/joined/done`, `dashboard_viewed`, `page_viewed`.
- `instrumentation.ts` and the error screens send `$exception`.

**Search**: canonicals, sitemap and structured data use `CANONICAL_URL` (www; the apex redirects). `SITE_URL` is only for links people share.
Guides (`/regalos-para/*`, `/amigo-invisible`) share `GuidePage`. `JsonLd` may only repeat text visible on the page.
`public/llms.txt` describes the product for assistants: update it when what it says changes.

---

## 12. Roadmap & Backlog

The backlog lives in **`ROADMAP.md`** (status, priority, owner — "Claude" for code, "Gian" for dashboard/account tasks).
Don't edit it in feature PRs: every PR touching it causes merge conflicts. Update it in a separate ROADMAP-only PR after the feature PRs merge, marking what landed. Strategy, brand voice and competitors are in
`docs/project/` — read them before product, copy or marketing work.

---

## 13. Cost & Hosting Notes

- **Supabase**: $10/month Pro (sa-east-1) — never downgrade without checking with user
- **Vercel**: live at **www.regala.me** (apex redirects to www). Project `regala-me` in team "Pinieri Amato Dev";
  every push to a branch gets a preview deployment (protected — use the Vercel MCP `get_access_to_vercel_url`
  to open it). Functions run in `gru1` (São Paulo, next to the DB) via `apps/web/vercel.json`.
- **Analytics / error tracking**: PostHog, sent from the server. See §11b.
- **Expo EAS**: Not yet configured. Mobile is paused; the web (mobile-first) is the focus.
- Always post the dollar cost explicitly before any `confirm_cost` call on infrastructure changes

---

## 13b. Working Agreements

- **One PR per theme**, branch from latest `main`, PR link always shared with the user (they want it every time).
- **Verify on the Vercel preview** before calling something done: mobile viewport (390px), no horizontal scroll,
  and the real flow (create list → add item → share → claim as anonymous gifter).
- Run `pnpm --filter web typecheck` before pushing; don't commit `apps/web/tsconfig.tsbuildinfo` changes.
- The production DB is shared by previews — clean up any test lists/claims you create.
- Product copy is **Argentine Spanish (voseo)**; code, comments and commits in English.

---

## 14. What the User Cares About

- **LATAM focus**: Argentine Spanish, ARS as default currency, WhatsApp as share channel
- **Zero friction for gifters**: No account required to claim — non-negotiable
- **"Papel de regalo" design** on web (chosen Dec 2026, replaced the brutalist one): see §8. No "AI slop": little text, real images, nothing decorative that means nothing
- **Mobile first**: Most users will open shared links on mobile browsers
- **Product URL extraction**: Big differentiator — paste a link, auto-fill the item
- Avoid mentioning Google Sheets or WhatsApp as primary CTA (both previously removed per user feedback)
- Never say "gratis para siempre" — honest about future premium possibility

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
- Author a backlog-ready spec/issue → invoke /spec
