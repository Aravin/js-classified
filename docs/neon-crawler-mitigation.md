# Neon free-tier exhaustion: crawler mitigation

## What was happening

The app has 10–15 human users per month, but Cloud Run logs showed **2,000+ requests to `/listings` in 7 days**:

- ~96% had user-agent `node` (Vercel SSR calling the API, not browsers).
- Requests came from AWS IP ranges (Vercel's function egress) and arrived around the clock, roughly every 5 minutes.
- ~1,600 of the sampled responses were **500s** with `PrismaClientInitializationError`.

Neon suspends the compute after 5 minutes of inactivity. Traffic every ~5 minutes means it never sleeps, so the free plan's **100 CU-hours/month** (400 hours at 0.25 CU) is consumed by non-user traffic. Each wake also produced a failed first query, which the crawler retried.

## Code changes in this repo

| Change | Where |
|---|---|
| Retry `PrismaClientInitializationError` / P1001 / P1017 with backoff (reads; writes only when the connection was never established) | `server/lib/prisma.ts`, wired in `server/index.ts` |
| 30s in-process cache for public listing list/detail/sitemap responses; cleared on successful mutations | `server/utils/response-cache.ts`, `server/api/routes/listing.routes.ts` |
| `Cache-Control` + `Vary` headers on public listing responses | `server/api/routes/listing.routes.ts` |
| Per-route rate limits: 60/min lists & details, 10/min sitemap | `server/api/routes/listing.routes.ts` |
| Fixed plugin encapsulation so the global rate limiter and Helmet hooks actually apply to API routes | `server/plugins/security.ts` |
| ISR at the Vercel edge: 5 min category/detail, 1 min rewards, 1 hour sitemap | `client/src/routes/category/[slug]/+page.ts`, `client/src/routes/list/[slug]/+page.ts`, `client/src/routes/rewards/+page.ts`, `client/src/routes/sitemap.xml/+server.ts` |
| Pooled Neon URL params (`pgbouncer`, `connection_limit`, timeouts) | `server/.env.example`; new Secret Manager version created |

## Manual steps still required

### 1. Cap the Neon compute at 0.25 CU

Neon console → project → **Compute** → edit the primary branch:

- **Autoscaling max: 0.25 CU** (or the lowest available).
- Keep **scale to zero** at 5 minutes.
- Confirm `idle_in_transaction_session_timeout` stays at 300s (it already is).

This prevents a burst from consuming 2 CU (8× faster quota burn).

### 2. Deploy the new secret and code

A new `DATABASE_URL` secret version (v2) was created with:

```
&pgbouncer=true&connection_limit=1&connect_timeout=10&pool_timeout=10
```

Existing Cloud Run instances will not pick it up until a new revision is deployed. The next Cloud Build deploy will do it, or force one:

```bash
gcloud run services update locful-api \
  --project=locful --region=asia-southeast1 \
  --update-secrets=DATABASE_URL=DATABASE_URL:latest
```

### 3. Block the crawler at the edge

Do **not** block user-agent `node` on `api.locful.com`: those requests are Vercel SSR, and blocking them breaks the site. The crawler hits the **frontend** (`locful.com`), and Vercel SSR fans out to the API.

Cloudflare (recommended; put `locful.com` behind the proxy):

- WAF custom rule on `/category/*` and `/list/*`: challenge or block ASN `AS16509` (Amazon) and known scraper user agents.
- Rate-limit `/category/*` and `/list/*` to ~60 requests/minute per IP, action "managed challenge".
- Cache rule for `/category/*` and `/list/*`: edge TTL 5 minutes, browser TTL 0.
- Optional for `api.locful.com`: cache `GET /listings*` for 30 seconds with `Authorization` bypass; rate-limit `GET /listings*` per IP.

Vercel Firewall alternative (if staying Cloudflare-free):

- Rate-limit `/category/*` and `/list/*`.
- Challenge Amazon ASN / known bots on HTML routes.
- Enable bot protection and AI-crawler blocking.

### 4. Fix uptime monitoring

Point monitors at:

```
GET https://api.locful.com/health
```

Never `?checks=true` — that runs `SELECT 1` and wakes the database. Check every 15–30 minutes at most.

### 5. Verify

- Neon console → Monitoring → compute active time should show short spikes instead of a flat line.
- Cloud Run logs should show far fewer `PrismaClientInitializationError` entries.
- `curl -i https://api.locful.com/listings?categoryId=8` should return `Cache-Control: public, s-maxage=30...`, `X-Cache: HIT` on repeat, and `x-ratelimit-limit: 60`.
- Vercel deployment should show ISR functions for the category/detail routes (check `.vercel/output/functions/category/[slug].prerender-config.json`).
