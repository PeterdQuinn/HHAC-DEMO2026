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
dashboard to get both connection strings.

| Variable | Required | Where it comes from |
|---|---|---|
| `DATABASE_URL` | **yes** | Connect → **Transaction pooler** (port `6543`). Append `?pgbouncer=true&connection_limit=10&pool_timeout=20`. This is what the running app uses. |
| `DIRECT_URL` | **yes** | Connect → **Direct connection** (port `5432`). Used by `prisma db push` and the seed — schema changes can't go through pgbouncer. |
| `COMPANY_SLUG` | **yes** | Which company row this deployment serves. Any slug; the seed creates it. |
| `COMPANY_NAME` | **yes** | Shown in the sidebar, quote letterhead and report footer. |
| `COMPANY_PHONE` / `COMPANY_EMAIL` / `COMPANY_ADDRESS` / `COMPANY_CITY` / `COMPANY_STATE` / `COMPANY_TIMEZONE` | no | Company details on the quote presenter. Sensible defaults if omitted. |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | no | **Not used.** Prisma talks straight to Postgres. Only needed if you later add Supabase Storage, Realtime or Auth. |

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

---

## Swapping in a client

Verified end to end: seeded a second tenant alongside the first, confirmed zero
row overlap and zero mutation of the first tenant, then switched back.

**Edit `.env` — these six lines are the whole swap:**

```bash
COMPANY_SLUG="acme-heating"                  # new tenant → new company row
COMPANY_NAME="Acme Heating & Air"            # sidebar, quote letterhead, browser tab
COMPANY_EMAIL="dispatch@acmeheating.com"     # also sets staff email domain
COMPANY_PHONE="(520) 555-0100"
COMPANY_ADDRESS="1400 N Stone Ave"
COMPANY_CITY="Tucson"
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

**Real, running off Postgres:**

- Every dashboard page — overview, jobs, technicians, customers, invoices,
  pricebook, reports.
- **Quote presenter** (Jobs → *Build Quote*): Bronze/Silver/Gold assembled live
  from the `pricebook_items` table. Change a price in the table and the quote
  changes.
- **Invoice command center**: total outstanding, 0–30 / 31–60 / 60+ aging
  buckets, overdue flags — all computed from the `invoices` table.
- **Monthly report drill-down**: click any month on Reports for revenue by
  service type and technician, every job, every invoice, payments in, parts
  purchased, and quote close rates. October is the fully-populated $33,000 month.

**Simulated demo actions (clearly labeled in the UI):**

- **Connect QuickBooks** — no Intuit OAuth. Flips the `integrations` row to
  connected and stamps invoices as synced, which un-gates Customers, Invoices
  and Pricebook. Data comes from our own database.
- **Missed-call flow** — no Twilio account, no SMS. Walks a seeded call through
  *missed → auto-text sent → lead created*, writing real rows at each step.

Both are swapped for real integrations by replacing the bodies of
`src/app/actions/quickbooks.ts` and `src/app/actions/twilio.ts`. Nothing else
in the app changes.

---

## Running the demo

1. Start on **Overview** — live stats, today's board, weekly revenue.
2. Click **Play missed-call flow** on the Missed Calls tile → a new lead appears
   in Customers.
3. Go to **Invoices** → **Connect QuickBooks** → *Connecting… / Importing…* →
   Customers, Invoices and Pricebook fill in and the banner goes green.
4. **Jobs** → **Build Quote** on any job → the three-tier close screen, printable.
5. **Reports** → click **October 2025** → the full month report, printable.

**Reset demo state** in the sidebar puts it all back for the next prospect.
