# fffshop

> _Tout ce que vous désirez, en un regard._ Everything you desire, at a glance.

fffshop is a product search for India: type “kettle” and see options from luxury, everyday/quick-commerce
and budget stores in one clean, photo-first page with pastel accents and lots of motion. Clicking a product opens it on the
store’s own site; fffshop never handles checkout.

Built with Next.js (App Router) + TypeScript (strict), Tailwind CSS v4, Framer Motion and Tone.js.

## Run it locally

Requires Node 20+ and pnpm (via Corepack, which ships with Node).

```bash
corepack enable          # once, makes `pnpm` available
pnpm install
cp .env.example .env.local   # optional: everything works with no keys
pnpm dev                     # http://localhost:3000
```

Other scripts:

| Command          | What it does                  |
| ---------------- | ----------------------------- |
| `pnpm build`     | Production build              |
| `pnpm start`     | Serve the production build    |
| `pnpm lint`      | ESLint                        |
| `pnpm typecheck` | `tsc --noEmit`                |
| `pnpm format`    | Prettier (with Tailwind sort) |

With no API keys, fffshop uses a built-in sample catalogue (~155 listings across 8 categories and 14
stores, including sample IKEA items) with real public-domain (CC0) category photos stored in `public/products/` (sources in
`public/products/CREDITS.md`), so everything works offline. They are generic photos per category, not the
exact branded products; real listings will use images from the stores' APIs.

## Environment variables

See [`.env.example`](.env.example). All are optional.

| Variable                                                                   | Purpose                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                                     | Public URL for OG/sitemap/canonical links                                 |
| `NEXT_PUBLIC_CONTACT_EMAIL`                                                | Contact address shown on `/privacy`                                       |
| `FFFSHOP_DISABLE_MOCK`                                                     | `1` hides the sample catalogue                                            |
| `AMAZON_CREATORS_CREDENTIAL_ID` / `_SECRET`, `AMAZON_MARKETPLACE`          | Amazon Creators API (replaces PA-API, retired 15 May 2026). Stub for now  |
| `AMAZON_ASSOCIATE_TAG`                                                     | Associates tag; added to every outbound amazon.in link right away         |
| `FLIPKART_AFFILIATE_ID` / `FLIPKART_AFFILIATE_TOKEN`                       | Flipkart Affiliate API (`Fk-Affiliate-Id` / `Fk-Affiliate-Token` headers) |
| `AFFILIATE_FEED_NETWORK` / `AFFILIATE_FEED_URL` / `AFFILIATE_FEED_API_KEY` | Generic affiliate-network product feed (Cuelinks/EarnKaro/Admitad). Stub  |
| `CUELINKS_PUBLISHER_ID` / `CUELINKS_API_KEY`                               | Convert outbound clicks into Cuelinks affiliate links                     |
| `DATABASE_URL`                                                             | Postgres for accounts and sync (Neon via Vercel Marketplace)              |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`                                    | Session secret; optional public URL for OAuth callbacks                   |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`                                | Google sign-in (OAuth web client)                                         |
| `CRON_SECRET`                                                              | Protects `/api/cron/price-check`; Vercel Cron sends it automatically      |
| `RESEND_API_KEY` / `ALERTS_FROM_EMAIL`                                     | Send price-drop emails via Resend (logged only when unset)                |
| `ALERTS_SIGNING_SECRET`                                                    | Signs unsubscribe links (falls back to `BETTER_AUTH_SECRET`)              |
| `FFFSHOP_MOCK_PRICE_DRIFT`                                                 | Dev: `1` makes sample prices move daily so alerts can fire                |

## Accounts and sync (optional)

Google sign-in turns on only when `DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are all set. Without them the "Sign in" button is hidden and everything stays in
localStorage, exactly as before.

- **Auth:** [Better Auth](https://better-auth.com) (`lib/auth.ts`, routes at `/api/auth/*`), Google only.
  Server code gets the user with `getSessionUser()` from `lib/auth-server.ts`.
- **Database:** Postgres via Drizzle ORM (`lib/db`). Schema in `lib/db/schema/*.ts`, SQL migrations in
  `drizzle/`. `pnpm build` applies pending migrations first when `DATABASE_URL` is set; `pnpm db:generate`
  creates a new migration after a schema change.
- **Data model:** `users` (+ Better Auth's `sessions`, `accounts`, `verifications`); `wishlist_items`
  (one row per saved product with a snapshot of title, price, image, store; `price` is the price when
  saved); `user_profiles` (pincode, recent searches, clicks).
- **Sync** (`components/AccountProvider.tsx`): the first sign-in on a browser merges that browser's
  data into the account (`POST /api/me/sync`); after that the account is the source of truth, pulled on
  load and when the tab regains focus. Hearts are pushed per item (`/api/me/wishlist`), history and
  pincode debounced (`PUT /api/me/profile`). Signing out clears the browser copy.

Setup: add Neon from the Vercel Marketplace (sets `DATABASE_URL`), create a Google OAuth "Web
application" client with redirect URI `https://<your-domain>/api/auth/callback/google` (and
`http://localhost:3000/api/auth/callback/google` for local dev), then set the remaining variables.

## How it fits together

```
app/
  (main)/layout.tsx     persistent <Shell> for "/" and "/search" (enables the shared-layout transition)
  (info)/about, privacy trust pages
  api/search/route.ts   GET ?q=&mode=&page=&pin= (uses lib/search.ts)
  api/trending/route.ts home-page shelf built from the same pipeline
  api/picks/route.ts    "Picked for you" from a taste summary (GET ?c=&b=&t=&p=)
  api/pincode/route.ts  reverse-geocode, only after "Use my location"
  go/[id]/route.ts      outbound click → log → linkWrapper → 302
  api/alerts/…          price-alert settings (signed in) and one-click unsubscribe
  api/cron/price-check  daily price-drop job (Vercel Cron)
components/             SearchBar (segmented pill), CategoryBar, ModeTabs, ProductGrid, ProductCard,
                        PriceTag, MusicPlayer, Logo, SkeletonGrid, EmptyState, PincodeChip, Shell, Results
lib/
  types.ts              Product, SearchProvider, Mode…
  retailers.ts          store registry (tier, domains, quick-commerce flag, colours)
  providers/            mock, amazonCreators, flipkart, affiliateFeed
  search.ts             provider fan-out, validation, dedupe, 10-min cache
  wishlist.ts           saved (hearted) product snapshots in localStorage (synced when signed in)
  auth.ts, auth-server.ts  Better Auth setup; getSessionUser()
  db/                   Drizzle client + schema (users, wishlist_items, user_profiles)
  userData.ts           server-side wishlist/profile reads, writes and first-login merge
  ranking.ts            dedupe (same brand + similar title → cheapest), per-mode sections, paging
  linkWrapper.ts        affiliate link conversion chain (Amazon tag → Cuelinks → plain)
  priceAlerts/          price-drop rules, provider lookup, daily run, Resend email, unsubscribe tokens
  cache.ts              in-memory LRU with TTL
  taste.ts              local search/click/heart history → taste summary
  personalize.ts        taste wire format, personal scoring, "Picked for you" selection
  music/engine.ts       track crossfader + Tone.js lo-fi generator
```

**Search API.** `/api/search` calls every enabled provider in parallel. Each gets its own 2.5s timeout
(`AbortController` + `Promise.allSettled`). Results are validated, de-duplicated, ranked for the mode,
paginated 24 at a time and cached in memory for 10 minutes. The response shape is
`{ query, mode, page, pageSize, total, hasMore, sections: [{ id, title, products }], tookMs }`.

**Modes.** _All_ shows three sections: La Sélection (premium), L’Essentiel (everyday) and Les Bonnes
Affaires (budget). _Something Unique_ shows only premium items, ranked by curation score. _Budget_
shows everything, cheapest first.

**Personal picks.** The browser turns its local history (recent searches, clicks, hearts; clicks and
hearts fade with a 30-day half-life) into a small taste summary: top categories, brands, tier lean and a
typical price per category (`lib/taste.ts`). That summary, never the history, is sent as `c`, `b`, `t`, `p`
params. `/api/picks` searches each favourite category and picks a varied shelf (category fit, brand, tier,
price fit and quality, with repeats of the same brand or category marked down). `/api/search` uses the same
summary to nudge the curated sections towards your brands and price; price-ordered sections never change.
Personalised responses are `Cache-Control: private`. “Start fresh” on the home shelf clears the history.

**Outbound clicks.** Tiles link to `/go/<id>?u=<url>` with `rel="noopener noreferrer sponsored"`. The
route looks the product up (falling back to `u`, but only if it is a known retailer domain, so it can’t
be used as an open redirect), logs the click, runs the URL through `lib/linkWrapper.ts`, and redirects.

**Price-drop alerts.** Signed-in shoppers tap the bell on a saved item to get an email when it gets
cheaper. Once a day (03:30 UTC, 9 AM IST, set in `vercel.json`) Vercel Cron calls
`/api/cron/price-check`, which loads every watch, asks each provider's optional `lookup(ids)` for the
current price (once per product), stores a price snapshot, and sends each shopper one digest email
through Resend. A watch fires when the price falls 5% below the price when saved, or to the shopper's
target price, then stays quiet until it drops another 5% (or recovers and drops again). Rules are in
`lib/priceAlerts/rules.ts`; emails carry signed one-click unsubscribe links. Providers without `lookup`
are simply not checked.

### Add a provider

1. Create `lib/providers/myStore.ts` exporting a `SearchProvider`:
   ```ts
   export const myStoreProvider: SearchProvider = {
     id: "my-store",
     name: "My Store",
     tier: "everyday",
     enabled: () => Boolean(process.env.MY_STORE_KEY),
     async search(q, { limit, signal, pincode }) {
       /* call the official API with `signal`, map to Product[] */
     },
     // Optional, enables price-drop alerts for this store's products:
     async lookup(ids, { signal }) {
       /* fetch current listings for ids this provider issued */
     },
   };
   ```
2. Add it to `PROVIDERS` in `lib/providers/index.ts`.
3. If it’s a new store, add it to `RETAILERS` in `lib/retailers.ts` (its `domains` power the `/go` allowlist).
4. Put its keys in `.env.example`.

### Add an affiliate link network

Implement `LinkWrapper` (`enabled`, `accepts`, `wrap`) in `lib/linkWrapper.ts` and add it to `WRAPPERS`.
The first enabled wrapper that accepts a URL wins; errors fall through to the next one.

## Data sources and scraping

**fffshop does not scrape.** All real product data must come from official APIs or affiliate-network product
feeds. Do not add code that bypasses robots.txt, terms of service, logins, rate limits or CAPTCHAs.
Respect each API’s limits (the Flipkart adapter enforces 20 requests/second and never caches feed URLs
longer than 9 hours, because they expire after about 10).

### Checking a provider

`GET /api/admin/providers?q=kettle` with `Authorization: Bearer $CRON_SECRET` runs a live test search through
every enabled provider and, for Flipkart, shows the raw response keys and the first mapped product.

### Provider status

| Source                 | Status                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sample catalogue       | Working                                                                                                                                                               |
| Amazon Creators API    | Stub, disabled until keys exist. `AMAZON_ASSOCIATE_TAG` already tags outbound amazon.in links                                                                         |
| Flipkart Affiliate API | Ready: switches on when both keys are set. Results are read from `products` or `productInfoList`, out-of-stock items are dropped. Confirm with `/api/admin/providers` |
| Affiliate feeds        | Stub (choose a network first)                                                                                                                                         |
| IKEA India             | Sample listings only. IKEA has no public product API; its affiliate programme runs through EarnKaro (≈5%). Live IKEA data needs a feed from the network or IKEA       |
| Cuelinks links         | Uses the Link Kit redirect format; confirm it in your Cuelinks dashboard. The API-based links are a TODO                                                              |

## Ambient music

The mini player starts on the first click, keypress or search (browsers block autoplay with sound),
remembers on/off and volume, and never auto-plays for someone who muted it.

Tracks come from `public/audio/tracks.json` (`[{ title, artist, src, license }]`). It ships empty, so the
player generates a gentle lo-fi loop with Tone.js instead (Fmaj7 → Em7 → Dm7 → Cmaj7 at 72 BPM, soft
electric piano, vinyl crackle, master ≈ 0.25).

**Only add royalty-free or properly licensed tracks**, and record the licence in the manifest. See
[`public/audio/README.md`](public/audio/README.md).

## Location and privacy

The “Deliver to” chip is opt-in. Geolocation is requested only when someone taps “Use my location”,
never on page load. Coordinates are rounded to about 100 m and sent once to `/api/pincode`, which asks
OpenStreetMap Nominatim for the pincode. Only the pincode is kept, in localStorage. Nominatim’s usage
policy allows light use only; switch to a commercial geocoder before real traffic.

Search history, clicks, music settings and pincode live only in the visitor’s localStorage. See `/privacy`.

## Deploy to Vercel

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Vercel: **Add New… → Project**, import the repo. Vercel detects Next.js and pnpm (from
   `packageManager` in `package.json`). No build settings need changing.
3. Under **Settings → Environment Variables**, add any provider/affiliate keys you have. The site URL
   is picked up from Vercel automatically; set `NEXT_PUBLIC_SITE_URL` once you add a custom domain.
4. Deploy. Later pushes to the default branch deploy automatically; pull requests get preview URLs.

Or from the CLI:

```bash
pnpm dlx vercel@latest          # first run links the project and makes a preview deploy
pnpm dlx vercel@latest --prod   # production deploy
```

Notes for serverless hosting:

- The search cache, product store and rate limiter live in memory per instance. That’s fine to start
  with; move them to Redis or Vercel KV when traffic grows.
- `/go` links carry the destination as an allowlisted `u` parameter, so clicks work even when a different
  instance served the search.
- Before applying to affiliate networks, make sure `/about`, `/privacy` and the footer disclosure are
  live on your production domain, and set `NEXT_PUBLIC_CONTACT_EMAIL`.
