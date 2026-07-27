# Setup — Full Stack Services HVAC Dashboard

Next.js 14 + Prisma + Supabase Postgres. Every screen reads from the database.
Switching from the demo company to a real client is a credentials paste plus a reseed.

---

## 1. Create a Supabase project

<https://supabase.com/dashboard> → **New project**. Save the database password —
Supabase only shows it once.

## 2. Set the environment variables

```bash
cp .env.example .env
```

Then fill in `.env`. In Supabase, click **Connect** at the top of the project
dashboard to get both connection strings. `.env.example` lists every variable the
app reads, with a comment on each; the table below is the short version.

| Variable | Required | Where it comes from |
|---|---|---|
| `DATABASE_URL` | **yes** | Connect → **Transaction pooler** (port `6543`). Append `?pgbouncer=true&connection_limit=10&pool_timeout=20`. This is what the running app uses. |
| `DIRECT_URL` | **yes** | Connect → **Direct connection** (port `5432`). Used by `prisma db push` and the seed — schema changes can't go through pgbouncer. |
| `COMPANY_SLUG` | **yes** | Which company row this deployment serves. Any slug; the seed creates it. |
| `COMPANY_NAME` | no | Sidebar, quote letterhead, browser tab. Defaults to *Full Stack Services LLC*. |
| `COMPANY_PHONE` / `COMPANY_EMAIL` / `COMPANY_ADDRESS` / `COMPANY_CITY` / `COMPANY_STATE` / `COMPANY_TIMEZONE` | no | Company details on the quote presenter. `COMPANY_CITY` also drives the live weather reading. |
| `WEATHER_*`, `HEAT_ADVISORY_THRESHOLD_F`, `DEMO_FORCE_*` | no | Live weather + the demo advisory switch. See [Weather](#weather--the-one-live-api) below. |
| `QUICKBOOKS_*`, `TWILIO_*` | no | **Not read today.** Only needed when those integrations go real. |
| `NEXT_PUBLIC_SUPABASE_*` / `SUPABASE_SERVICE_ROLE_KEY` | no | **Not used.** Prisma talks straight to Postgres. |

Both connection strings look like:

```
postgresql://postgres.abcdefghijklm:YOUR-PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=10&pool_timeout=20
```

Replace `abcdefghijklm` with your project ref and `YOUR-PASSWORD` with the DB
password. If the password contains `@ : / ?` etc., URL-encode it.

## 3. Create the tables and load the demo data

```bash
npm install
npm run db:setup     # prisma db push + seed
npm run dev
```

Open <http://localhost:3000/dashboard>.

---

## Schema isolation

All 12 tables live in a dedicated `hvac` Postgres schema, not `public`:

```prisma
datasource db {
  schemas = ["hvac"]
}
```

Prisma manages only the schemas listed there. If the target Supabase project
already hosts another application in `public`, its tables are invisible to
`prisma db push` and cannot be altered or dropped by it — which is exactly the
situation this project is in, sharing a database with a CRM app.

To point the demo at a plain empty project instead, change `schemas` to
`["public"]` and drop the `@@schema("hvac")` lines (or just leave it as-is —
a dedicated schema works fine on an empty database too).

## Scripts

| Command | Does |
|---|---|
| `npm run db:setup` | Create tables, then seed. First-run command. |
| `npm run db:seed` | Reseed only. Wipes this company's rows and rebuilds them. |
| `npm run db:push` | Sync schema changes without seeding. |
| `npm run db:reset` | Drop everything and rebuild from scratch. |
| `npm run db:studio` | Prisma Studio — browse the data. |

The seed builds "today's" dispatch board for the day it runs. Pages resolve the
day through `src/lib/operating-day.ts`, which falls back to the most recent day
that has work and says so in the UI, so an old seed shows a full board instead of
an empty one. Reseed any time you want the board to be literally today.

---

## Swapping in a client

Verified end to end: seeded a second tenant alongside the first, confirmed zero
row overlap and zero mutation of the first tenant, then switched back.

**Edit `.env` — these lines are the whole swap:**

```bash
COMPANY_SLUG="acme-heating"                  # new tenant → new company row
COMPANY_NAME="Acme Heating & Air"            # sidebar, quote letterhead, browser tab
COMPANY_EMAIL="dispatch@acmeheating.com"     # also sets staff email domain
COMPANY_PHONE="(520) 555-0100"
COMPANY_ADDRESS="1400 N Stone Ave"
COMPANY_CITY="Tucson"                        # also switches the live weather reading
COMPANY_STATE="AZ"
COMPANY_TIMEZONE="America/Phoenix"
```

Then, depending on the situation:

```bash
# Same database, additional tenant — existing tenants are untouched
npm run db:seed

# The client's own Supabase — also swap DATABASE_URL / DIRECT_URL first
npm run db:setup

# Restart so Next picks up the new environment
npm run dev
```

Switching *back* to a previous tenant is only the `.env` edit plus a restart —
**no reseed**, because each tenant's rows stay in the database untouched.

`npm run db:seed` deletes and rebuilds rows for the company in `COMPANY_SLUG`
only. Other tenants are never touched — the seed scopes every delete by
`companyId`, which is why re-seeding one client can't disturb another.

To remove a tenant entirely, delete its `Company` row; every child table
cascades.

### Why the isolation holds

Every table carries a `companyId`, every query is scoped by it, and the tenant
is resolved in exactly one place (`src/lib/tenant.ts`) from `COMPANY_SLUG`.
Nothing about the company is hardcoded — page title, sidebar branding, quote
letterhead and staff email domains all derive from the environment.

---

## What's real vs. simulated

| Integration | Status | Lives in |
|---|---|---|
| **Weather / heat advisory** | **LIVE** — real Open-Meteo calls | `src/lib/integrations/weather.ts` |
| **QuickBooks** | Simulated | `src/lib/integrations/quickbooks.ts` |
| **Twilio / missed calls** | Simulated | `src/lib/integrations/twilio.ts` |
| **LLM / AI** | Not used anywhere | — |

**Real, running off Postgres:**

- Every dashboard page — overview, jobs, dispatch, technicians, customers,
  invoices, pricebook, reports.
- **Dispatch board and technician command center**: assignment writes to
  `Job.technicianId` + `status`, and both pages read the same query, so a move on
  either shows on the other and survives a refresh.
- **Quote presenter** (Jobs → *Build Quote*): Bronze/Silver/Gold assembled live
  from the `pricebook_items` table. Change a price in the table and the quote
  changes. This is deterministic math, **not** an AI feature — there is no model
  call anywhere in the app.
- **Invoice command center**: total outstanding, 0–30 / 31–60 / 60+ aging
  buckets, overdue flags — all computed from the `invoices` table.
- **Monthly report drill-down**: click any month on Reports for revenue by
  service type and technician, every job, every invoice, payments in, parts
  purchased, and quote close rates.

**Simulated demo actions (clearly labeled in the UI):**

- **Connect QuickBooks** — no Intuit OAuth. Flips the `integrations` row to
  connected and stamps invoices as synced, which un-gates Customers, Invoices
  and Pricebook. Data comes from our own database.
- **Missed-call flow** — no Twilio account, no SMS. Walks a seeded call through
  *missed → auto-text sent → lead created*, writing real rows at each step.

Each simulated integration is isolated to one adapter file under
`src/lib/integrations/`. The server actions in `src/app/actions/` are thin
wrappers that only call the adapter and revalidate the page.

### Weather — the one live API

`src/lib/integrations/weather.ts` calls Open-Meteo (free, no key, no account) for
the current temperature in `COMPANY_CITY`, server-side. Readings are held in
memory for `WEATHER_CACHE_MINUTES` (default 15). Requests time out after 4
seconds, and on failure the last good reading is reused, then
`WEATHER_FALLBACK_TEMP_F` — the page never blocks and never errors on weather.

The heat advisory (Overview banner + amber header badge) turns on at or above
`HEAT_ADVISORY_THRESHOLD_F`, default 95°F.

**Demoing on a mild day:** set `DEMO_FORCE_HEAT_ADVISORY="true"` to force the
advisory on while still showing the real temperature, and optionally
`DEMO_FORCE_TEMPERATURE_F="108"` to pin the number too. Unset both to go back to
purely real conditions. On Vercel, flip these in Project → Settings →
Environment Variables and redeploy.

---

## Going real

Each simulated integration is one file. Replacing that file's body is the whole
job — no page, query or component changes.

### QuickBooks → Intuit

1. Create an app at <https://developer.intuit.com> → get **Client ID** and
   **Client Secret**. Register the redirect URI (e.g.
   `https://your-app.vercel.app/api/quickbooks/callback`).
2. Set `QUICKBOOKS_CLIENT_ID`, `QUICKBOOKS_CLIENT_SECRET`,
   `QUICKBOOKS_REDIRECT_URI`, `QUICKBOOKS_ENVIRONMENT` (`sandbox` first).
3. Add token storage: `accessToken`, `refreshToken`, `realmId` columns on the
   `Integration` model, then `npm run db:push`. Intuit refresh tokens roll every
   24 hours, so store the new one on every refresh.
4. Split `connectQuickBooksAccount()` into *start authorization* (returns
   Intuit's consent URL) and *finish authorization* (handles the callback), then
   run the import.
5. Replace the counting queries in that file with reads from
   `https://quickbooks.api.intuit.com/v3/company/{realmId}/query` for
   `Customer`, `Invoice` and `Item`. Write the returned ids into
   `Customer.qbId`, `Invoice.qbInvoiceId` and `PricebookItem.qbItemId` — those
   columns already exist for this.
6. Delete the QuickBooks reset block from `src/app/actions/demo.ts`; demo reset
   is walkthrough tooling, not part of a live install.

### Twilio → real calls and SMS

1. Buy a number in the Twilio Console. Set `TWILIO_ACCOUNT_SID`,
   `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_WEBHOOK_SECRET`.
2. Add `app/api/twilio/voice/route.ts` for the voice status callback and point
   the number's "A call comes in" webhook at it. Verify the
   `X-Twilio-Signature` header before trusting the payload. Create the
   `MissedCall` row when a call ends `no-answer` or `busy`.
3. In `captureNextMissedCall()`, replace the "find the next seeded call" lookup
   with the row the webhook just created, and send the auto-text with
   `POST https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages.json`
   (basic auth: SID + auth token).
4. Add `app/api/twilio/sms/route.ts` for inbound replies; match on the caller's
   number and call the existing `convertMissedCallToCustomer()`.

The database transitions stay identical in both cases, which is why the UI needs
no changes.

---

## Deploying to Vercel

The app is a standard Next.js 14 App Router project — no custom server, no
hardcoded URLs, no secrets in the repo (`.env` is gitignored; only
`.env.example` is committed).

1. **Push to GitHub.** Include the deletion of any `*.local.ts` scratch files —
   `git add -A`.
2. **Import the repo** at <https://vercel.com/new>. Framework preset: **Next.js**
   (auto-detected). Build command `npm run build`, install command `npm install`,
   output directory default. `postinstall` runs `prisma generate` automatically,
   so no build-command override is needed.
3. **Set environment variables** (Project → Settings → Environment Variables),
   for Production *and* Preview:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Supabase **transaction pooler** URI, port 6543, with `?pgbouncer=true&connection_limit=10&pool_timeout=20` |
   | `DIRECT_URL` | Supabase **direct/session** URI, port 5432 |
   | `COMPANY_SLUG` | e.g. `full-stack-services` |
   | `COMPANY_NAME` | e.g. `Full Stack Services LLC` |
   | `COMPANY_PHONE`, `COMPANY_EMAIL`, `COMPANY_ADDRESS`, `COMPANY_CITY`, `COMPANY_STATE`, `COMPANY_TIMEZONE` | optional, but set `COMPANY_CITY`/`COMPANY_STATE` so the weather matches the client |
   | `DEMO_FORCE_HEAT_ADVISORY` | optional, `true` to force the advisory for a demo |

   Serverless functions must use the **pooled** connection — the direct URI will
   exhaust Postgres connections under Vercel's concurrency.
4. **Seed the database once** from your machine, pointing at the same Supabase
   project (Vercel's build does not seed):

   ```bash
   npm run db:setup
   ```
5. **Deploy.** Vercel builds and gives you `https://<project>.vercel.app`. Open
   `/dashboard`.
6. **Custom domain** (optional): Project → Settings → Domains.

Redeploy after changing any environment variable — Next reads them at build and
boot, not per request.
