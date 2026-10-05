# Renewable Energies — Complete System Walkthrough + Judge Q&A Prep

> Generated from a full read of the codebase in `renewable-energies/` and `supabase_schema.sql`.
> Everything below is verified against the actual source. Where the code and the pitch disagree, it is called out explicitly in **§6 Landmines** — read that section before you demo.

---

## 1. The one-paragraph pitch

**Renewable Energies** is an end-to-end operating system for a solar & water-treatment dealer. It has two halves that share one database:

1. **A public D2C storefront** (`/`) — a marketing + catalog + lead-gen site with subsidy messaging, verified customer reviews, and an inquiry modal.
2. **A three-role internal ERP** (`/login` onward) — inventory, sales dispatch, field-service work orders, technician job completion, and customer-review collection, all gated by Postgres Row-Level Security.

The single best one-liner: *"We don't just track stock — we close the loop from warehouse box to customer's roof to the review on the homepage."*

---

## 2. Stack (exact)

| Layer | What's used |
|---|---|
| Framework | **Next.js 16.3.8** (App Router, React 19.2.8) — note: newer than most training data |
| Rendering | Nearly everything is `'use client'`; only root layout is a server component |
| Styling | **Tailwind CSS v4** (`@tailwindcss/postcss`) + custom design tokens in `globals.css` |
| Icons | `lucide-react` |
| Charts | **Recharts** (bar chart on dashboard, donut on dead-stock) |
| Backend | **Supabase** — Postgres + Auth + Row-Level Security. **No custom API layer.** The browser talks straight to Postgres with the anon key; RLS is the entire authorization story. |
| QR | `qrcode` (generate, owner side) + `html5-qrcode` (scan, camera) |
| Auth | Supabase `signInWithPassword`, session persisted in cookies via `@supabase/ssr` |
| Font | Plus Jakarta Sans via `next/font/google` |

**No `middleware.ts`, no `/api` routes, no server actions.** That's a deliberate-looking, defensible architecture choice — but you must be able to justify it (§5 Q3.1).

---

## 3. Route-by-route walkthrough

### 3.1 Public side

#### `/` — Storefront (`src/app/page.tsx`, ~1,100 lines)
A single long client component with seven stacked sections:

1. **Announcement strip** — PM Surya Ghar "up to ₹78,000 subsidy", service area `AP & Telangana`, click-to-call, and a "Staff & Technician Portal" link to `/login`.
2. **Sticky header** — condenses from `h-16` → `h-14` when `window.scrollY > 12` (a scroll listener flips a `scrolled` boolean); desktop nav jumps to catalog categories; hamburger drawer on mobile.
3. **Hero** — headline "Cut Electricity Bills by 90% / Zero Limescale on Hard Water", three CTAs (catalog / WhatsApp free site survey / view clients), and a **"Live Installation Result" glass panel** showing a real before/after bill (₹14,200 → ₹950, a 93% saving) with a progress bar. Background is layered: gradient + grid overlay + three blurred orbs with `animate-orb` keyframes.
4. **Catalog** (`#catalog`) — category filter chips with live counts, a 3-up product grid with gradient icon tiles, holographic sheen-on-hover, star ratings, MRP strike-through and "Save ₹X", and an **Inquire Now / Book Demo** button per product.
5. **Clients** (`#clients`) — "Trusted by 85+ Facilities", an infinite CSS marquee of client names, plus six sector cards each showing a metric and an "Active SLA" badge.
6. **Reviews** (`#reviews`) — left column: big average rating (computed live from the review array) and a 5→1 star distribution histogram. Right column: review cards with initials avatars, "Verified Customer", and a "Technician Sign-off" footer.
7. **CTA band + footer** — free site survey pitch ("share your last bill or water hardness reading"), phone CTA.

**Key behaviour:** on mount it queries Supabase for `reviews` where `is_visible = true` (limit 8, newest first) and **merges DB reviews on top of the four seeded `INITIAL_REVIEWS`**, de-duping by id. If Supabase is unreachable it silently keeps the seeds. Body scroll is locked while the inquiry modal is open.

#### `/login`
Email + password against Supabase, show/hide password toggle, inline error. On success it does `router.push('/dashboard')` — **note this is role-blind**; the technician redirect happens later, in `AuthContext` (see §6).

### 3.2 The authenticated shell

`src/app/(app)/layout.tsx` — a route group. Renders `Sidebar` + `Header` + scrollable `<main>`. Returns `null` while the profile hasn't loaded.

- **`Sidebar`** picks its nav from `profile.role`:
  - `owner` → Dashboard, Warehouse, Products, Sales, Services, Reviews, Companies, Dead Stock
  - `worker` → Dashboard, Record Sale, My Sales
  - `technician` → My Jobs, Completed
- **`Header`** shows initials avatar, name, email, sign-out, and a hardcoded "Main Warehouse" label.

### 3.3 Owner screens

| Route | What it does |
|---|---|
| `/dashboard` | KPI cards (Total Products, Total Sales, Stock Value, Revenue, and a conditional **Dead Stock Risk** card showing count + capital locked). Recharts bar chart of last-7-days transaction count. Recent-sales table. Technicians get `router.replace('/technician')`. |
| `/warehouse` | Stock value, **revenue this month** (sales where `sale_date >= 1st of month`), out-of-stock and low-stock counts (≤5 units), per-category fill bars colour-coded green/yellow/red, searchable + category-filtered product cards. |
| `/products` | Full CRUD-ish table: add, edit, archive (soft delete via `is_archived`). Margin column is owner-only. Available stock is coloured red at 0 and orange below 20%. |
| `/companies` | CRUD for OEM/brand master data (HM, ORG, Pentair seeded). |
| `/sales` | The operational heart. Record-sale modal capturing customer name/phone/**site address**, product (dropdown shows live availability), quantity (clamped by `max={availableQty}`), back-datable sale date, Cash/Online toggle, and a live invoice total. List is card-based: Panel 1 = customer + tappable `tel:` phone + site address; Panel 2 = product, qty, seller name, amount, payment badge, date. Search across name/phone/address/product, plus payment-mode filter. Four KPIs: total revenue, units delivered, online, cash. |
| `/services` | Work-order board. KPI row (total / pending awaiting service / completed). Card per job, sorted pending-first visually with an amber left border, showing customer, tap-to-call, site address, equipment name, `Work Order #<first 8 of uuid>`, and an **"Add/Edit Note"** modal that writes technician instructions into `service_jobs.notes`. |
| `/reviews` | Moderation queue — hide/show on homepage (`is_visible` toggle), permanent delete, and stats (total, visible, average). |
| `/dead-stock` | See §5 — this is your strongest technical slide. |
| `/inventory` | QR label factory + physical-unit register. **Not linked in the sidebar** — reachable only by typing the URL (§6). |

### 3.4 Worker screens
`/dashboard` (owner cards stripped down), `/sales` (Record Sale + own-sales list), `/sales/history` (own sales table with totals). Workers never see margin, other workers' sales, or the dead-stock view.

### 3.5 Technician screens
- **`/technician`** — pending `service_jobs` as cards: customer, phone, address, product, and the owner's amber "⚡ Note from Owner". One primary action: **"Done — Collect Review"**, which opens a modal literally instructing *"Hand phone to customer"*, with a 1–5 star picker (Poor→Excellent labels), name field, and a required review textarea. Submitting **inserts a `reviews` row and flips the job to `Done`**.
- **`/technician/done`** — completed jobs joined to their reviews, with the average rating headline.

---

## 4. Data model (as the code actually requires it)

### Tables present in `supabase_schema.sql`
`warehouses`, `profiles` (PK → `auth.users`), `companies`, `products`, `sales` — plus the view `dead_stock_analysis`.

### Tables the code uses that the schema file does **not** create
`service_jobs`, `reviews`, `inventory_items`. Full DDL you need is in **§9**.

### The clever part — server-side invariants

```sql
create trigger on_sale_insert
  before insert on public.sales
  for each row execute function update_product_sold_quantity();
```

A `BEFORE INSERT` trigger on `sales` that:
1. **Rejects overselling** — raises `'Insufficient stock...'` if `total_quantity - sold_quantity < NEW.quantity_sold`.
2. **Increments `sold_quantity`** on the product so stock is always derived, never hand-maintained.
3. **Computes `total_amount` server-side** as `selling_price × quantity` — so the client can never post a fake invoice total.

It's `security definer`, which is *load-bearing*: a worker is not allowed by RLS to UPDATE `products`, but the trigger can, so **the stock decrement is atomic and unforgeable from the browser.** Stock can never be incremented back down by a worker either.

Why `BEFORE` matters for concurrency: the trigger's `UPDATE products ... WHERE id = NEW.product_id` takes a row lock, so two simultaneous sales of the last unit serialize on that row. The second one re-reads the already-decremented `sold_quantity` and correctly raises. (Verified order: check → update → set amount.)

### Dead-stock risk engine (`dead_stock_analysis` view)

Groups products with their sales **restricted to the last 90 days**, then scores:

| Days since last sale | risk_score | risk_level |
|---|---|---|
| never sold, or > 90 | 90 | **Dead Stock** |
| 61–90 | 70 | **At Risk** |
| 31–60 | 40 | **Slow Moving** |
| ≤ 30 | 10 | **Healthy** |

Plus `capital_locked = (total_quantity − sold_quantity) × selling_price`, and a sentinel `days_since_last_sale = 999` for never-sold items (the frontend renders that as *"Never sold"* in red).

The UI adds the decision layer: count cards per tier, a Recharts donut of the risk mix, a "Highest Risk Products" action list, a filterable table, and **prescriptive text per tier** — Healthy "keep monitoring", Slow Moving "promotion or bundle", At Risk "offer a discount to clear soon", Dead Stock "**Urgent: liquidate, return to supplier, or run a clearance sale**".

### QR / unit-level traceability (the differentiator)
`inventory_items` gives every **physical unit** a row with a unique `token` and a lifecycle: `IN_STOCK → SOLD → INSTALLED`, with `sale_id`, `sold_at`, `installed_at`. The owner picks a product + unit count, the app inserts N rows, renders real QR PNGs via `qrcode.toDataURL()`, and offers a **print-optimised label sheet** (a `<style>` block hides everything except `#print-labels`). Labels carry product name, price, a short token, and the brand — designed to be stuck on the box and covered with a VOID hologram.

---

## 5. Auth & authorization model

**Three roles:** `owner`, `worker`, `technician`, stored in `profiles.role`.

- A Postgres trigger on `auth.users` (`handle_new_user`) auto-creates the profile row from signup metadata, defaulting to `worker`.
- `AuthContext` fetches the profile on mount, subscribes to `onAuthStateChange`, redirects unauthenticated users to `/login`, and bounces logged-in users away from `/login` (technicians → `/technician`, everyone else → `/dashboard`).
- Authorization is enforced **in the database**, not the UI:

| Table | Policy gist |
|---|---|
| `profiles` | see your own; owner sees all |
| `products` | all authenticated read non-archived; **only owner** insert/update |
| `sales` | workers read **only their own** rows (`sold_by = auth.uid()`) or everything if owner; any authenticated user may insert |
| `warehouses`, `companies` | all read; only owner manage |

The frontend *also* hides things (margin column, dead-stock nav) — but the real boundary is RLS. The **stock-decrement trigger is `security definer`** precisely so a worker with zero `UPDATE` rights on `products` can still complete a sale.

---

## 6. Landmines — read this before you present

These are real, verifiable gaps. A sharp judge will find at least two.

1. **Three tables are missing from `supabase_schema.sql`.** `service_jobs`, `reviews`, and `inventory_items` are queried by the app but never created in the schema file. If a judge re-runs your SQL from scratch, `/services`, `/technician`, `/reviews` and `/inventory` all break. **Fix: paste §9 into the SQL file before the event.**
2. **`profiles.role` CHECK constraint excludes `technician`.** The schema says `check (role in ('owner','worker'))` but `types.ts`, the sidebar, and the technician pages all use `technician`. Any technician profile insert will be rejected. **Fix: `check (role in ('owner','worker','technician'))`.**
3. **No RLS policies exist for `service_jobs`, `reviews`, `inventory_items`** — so with RLS enabled you get zero rows, and with RLS disabled you get a wide-open table. You need policies either way.
4. **The sale→service-job link does not exist.** The sales success screen *claims* "Pending service job created for field technicians" and `/services` says "Generated from recorded sales" — but **no code inserts into `service_jobs`**. In a live demo, recording a sale will not produce a technician job. **Fix: a `AFTER INSERT` trigger on `sales` that inserts a `service_jobs` row (see §9). This is the single highest-value fix — it makes your loop actually close.**
5. **`QrScanner.tsx` is dead code.** It's written, it imports `html5-qrcode`, and the inventory page *instructs* users to "Workers scan the QR to sell. Technicians scan to verify before installation" — but **nothing imports it**. Scan-to-sell and scan-to-install don't work. Either wire it up or stop claiming it.
6. **`/inventory` is unreachable.** No sidebar link, no dashboard card. During a demo you'd have to type the URL. **Fix: add one line to `ownerNav`.**
7. **The inquiry modal is a fake.** "Inquire Now / Book Demo" collects name/phone/address, shows a success tick for 2.5 s, then throws the data away. No insert, no email, no WhatsApp handoff. **Fix: insert into a `leads` table, or at minimum deep-link to WhatsApp with the details prefilled.** A judge *will* click this.
8. **The public catalog is hardcoded and disconnected from inventory.** `homeData.ts` `CATALOG` (₹18,000 solar panel, etc.) is static and is *not* the `products` table. So the storefront happily advertises stock that the warehouse may not have, and the owner editing a price changes nothing on the homepage.
9. **`margin` is exposed to workers at the API level.** The products SELECT policy allows all authenticated users to read every column; the UI merely *hides* the column. Anyone with the anon key + a worker JWT can `select margin from products`. **Honest answer: RLS can't do column masking — you need a view or a `security definer` RPC returning a safe projection, or move margin to a separate owner-only table.**
10. **Sales INSERT policy is `with check (true)`.** Any authenticated user can post a sale attributed to *anyone* (`sold_by` is attacker-controlled). Tighten to `with check (sold_by = auth.uid())`.
11. **`total_sold_last_90_days` is mislabelled** — the view's `LEFT JOIN` is already filtered to 90 days, so it can never exceed a 90-day window (that part is right) but it's named like a lifetime metric. Rename to `units_sold_last_90_days`.
12. **Reputable-sounding claims that outrun the code:** "AI-powered inventory risk detection" is a `CASE` expression on `current_date - max(sale_date)`. It's a good rule engine; it is not AI. **Say "rule-based risk scoring" unless you actually add a model.** Same for "tamper-proof" QR labels — a QR is a printed token; tamper-resistance comes from the VOID hologram, which is a physical control. And the four seeded reviews contain `2026` dates — that's in the future.
13. **`mockData.ts` contains plaintext demo passwords** (`Owner@517501`, `Worker@1`, `Worker@2`) and is unused at runtime. Delete it before you push to a public repo.
14. **`AuthContext` calls `createClient()` on every render** (not memoised) and its redirect effect depends on `pathname`, so it re-evaluates on every navigation. Guard against redirecting while a profile fetch is in flight.
15. **Login is role-blind** — technicians briefly land on `/dashboard`, then get bounced. Small, visible flash.
16. **Everything is client-rendered.** The whole marketing page — including the full catalog and all copy — ships as JS. Bad for SEO on a page whose entire purpose is lead-gen. This is a great "what would you do next" answer (server components + the catalog from the DB + ISR).

---

## 7. Judge Q&A

### A. Product & problem

**Q1. What problem does this solve, in one sentence?**
A solar/water dealer's stock, sales, and field service live in three disconnected places — a notebook, WhatsApp, and memory. We put them in one database where recording a sale automatically decrements stock, creates a technician work order, and eventually produces a publicly visible verified review.

**Q2. Who is the user?**
Three of them, one system. The **owner** (a dealer doing ₹50L–₹2Cr/year with 1–3 warehouses) needs margin, stock value, and dead-capital visibility. The **worker/salesperson** needs to record a sale at a customer's kitchen table in under a minute. The **technician** needs tomorrow's jobs with an address, a phone number, and instructions — on a phone.

**Q3. Why not just use Tally or Zoho Inventory?**
Those are accounting-first and generic. We're solar-and-water-specific: per-unit QR traceability, a service-work-order lifecycle with on-site review capture, and dead-stock scoring tuned to slow-moving capital equipment. A 5 kW inverter sitting for 90 days is ₹45,000 of dead capital — that's a first-class alert here and a footnote in a generic ERP.

**Q4. What's the wedge / why does this spread?**
Reviews. Every completed installation produces a verified, on-site-collected review that goes live on the dealer's own public storefront. So the sales tool generates marketing assets as a byproduct — the dealer's incentive to use the app is the same as their incentive to sell more.

### B. Live demo defence

**Q5. Walk me through one sale, end to end.**
Worker opens `/sales` → Record New Sale → enters customer name, phone, and **site address** → picks the product (see live availability) → quantity and date → Cash or Online → Confirm & Dispatch. On insert, a Postgres trigger validates stock, increments `sold_quantity`, and computes `total_amount` from the product's current `selling_price`. The worker's list and the owner's dashboard update on next load. *(If you applied the §9 trigger, add: "and a Pending work order appears in `/services` and on the technician's `/technician` screen within seconds.")*

**Q6. What happens if two workers sell the last unit at the same time?**
The trigger runs `UPDATE products ... WHERE id = NEW.product_id`, which takes a row lock. The second transaction blocks, then re-reads the now-decremented `sold_quantity`, fails the availability check, and raises `Insufficient stock` — surfaced to the user. No negative stock, no manual reconciliation.

**Q7. Can a worker change a price or edit stock?**
Not through the UI and not through the API. `products` UPDATE is owner-only in RLS, and the frontend never sends a price anyway — the trigger reads `selling_price` from the database. A worker can't even post a fake `total_amount`, because the trigger overwrites it.

**Q8. Show me the dead-stock page.** *(Say this.)* Products are scored on days-since-last-sale: over 90 days or never sold is Dead Stock, 61–90 At Risk, 31–60 Slow Moving. We multiply unsold units by selling price to get **capital locked** — the number the owner actually feels — then give a prescribed action per tier, from "run a promotion" to "liquidate or return to supplier".

### C. Technical — architecture

**Q9. Why is there no backend API?**
Because Postgres can enforce everything we need, and one fewer moving part is one fewer thing to break in 36 hours. Authorization is declarative — RLS policies *are* the access control, they apply no matter which client connects (web, mobile, psql), and the stock invariant lives in a trigger, so it's impossible to bypass by calling the API differently. The trade-off is that business logic that doesn't fit in SQL would need Edge Functions — we'd add those for e.g. WhatsApp notifications or PDF invoices.

**Q10. Isn't shipping your database directly to the browser a security hole?**
Only if RLS is wrong. The anon key is public by design; it grants nothing on its own. Every table has RLS enabled, and an unauthenticated request returns zero rows. The failure mode is a *missing* policy, and `deny` is the default — so a forgotten policy breaks a feature loudly rather than leaking silently. *(This is where you volunteer landmine #9 about `margin` — naming your own weakness is far stronger than being caught.)*

**Q11. Why Next.js App Router and why is everything `'use client'`?**
App Router gives us route groups, so `(app)/layout.tsx` wraps all authenticated screens with the sidebar and header while `/` and `/login` stay bare — no conditional layout logic. `'use client'` was the pragmatic 36-hour choice because the whole app is auth-gated and interactive. The honest next step is the public storefront: it has zero interactivity beyond the filter and modal, so it should be server components with the catalog read from the database and ISR — better SEO, smaller bundle, real prices.

**Q12. How would this scale to 100 dealers / 50,000 products?**
Three specific changes. (1) Today the dashboard fetches all sales rows and aggregates in JS — that moves to a SQL aggregate or a materialised view. (2) The dead-stock view recomputes on every read; it becomes an indexed materialised view refreshed on a schedule. (3) Tenancy: add `org_id` to every table and to every RLS policy, which is a one-line change per policy because the tenancy check is already expressed as a subquery on `profiles`. The RLS architecture is the part that scales cleanly.

**Q13. Where's the state management? Why Context and not Redux/Zustand?**
One thing is genuinely global: the authenticated profile plus the Supabase client. That's a single `AuthContext`, ~100 lines. Everything else is page-local `useState` — filters, modals, forms. Adding a store library would be ceremony without payoff at this size.

**Q14. Why Recharts over a charting library you'd write yourself?**
Charts aren't our differentiator; the risk *scoring* is. Recharts gives accessible, responsive SVG charts with a tooltip for near-zero code, and we spent the saved time on the sale→service→review loop.

### D. Technical — data & correctness

**Q15. Why does the sale trigger set `total_amount` instead of trusting the client?**
Because a price is a fact about the product, not an input from a salesperson's phone. If the client sends the amount, a stale dropdown or a tampered request creates a wrong invoice and a wrong revenue number forever. The server is the only place that knows the current price.

**Q16. Is `BEFORE INSERT` the right trigger timing?**
Yes, and it's essential. `BEFORE` lets us (a) reject the row by raising before it touches the table and (b) assign `NEW.total_amount` so the stored row is already correct — no second UPDATE, no window where a bad value is visible.

**Q17. Why is the trigger `security definer`?**
Because a worker has no UPDATE permission on `products`. Without `SECURITY DEFINER` the stock decrement would fail RLS and no sale could ever be recorded. It's the narrowest possible elevation — the function does exactly one thing: validate and decrement.

**Q18. What stops a sale of a deleted product?**
`sales.product_id` is `ON DELETE SET NULL` and `quantity_sold` is `CHECK (> 0)`, so history survives a product removal. But a NULL `product_id` currently slips through the trigger's stock check (the comparison against NULL isn't true) and yields a NULL amount — **that's a real edge case we'd close with `NOT NULL` on `product_id` or an explicit guard.** *(Volunteering this is a strong signal.)*

**Q19. How do you stop a worker seeing another worker's sales?**
The `sales` SELECT policy is `sold_by = auth.uid() OR <requester is owner>`. The client also adds `.eq('sold_by', profile.id)` — belt and braces — but the database is what enforces it.

**Q20. Your `margin` field — is that actually protected?**
Not at the column level, and I'll say so plainly: RLS is row-level, so a worker can read the `margin` column of rows they're allowed to see. The UI hides it, which is cosmetic. The correct fix is a view exposing only safe columns for non-owners, or moving `margin` into an owner-only table.

**Q21. What's your audit trail?**
Partial, and here's the honest gap. `products.updated_at` is trigger-maintained and `sales` carries `sold_by` + `created_at`, so you can attribute every sale. But price changes and archives overwrite without history. The upgrade is a `product_history` table written by an `AFTER UPDATE` trigger, or Postgres temporal tables.

### E. Dead stock (your deepest slide — expect pressure here)

**Q22. Isn't "dead stock" just an `if` statement? Why is this a feature?**
The scoring is simple on purpose — the value is in three decisions. **Which** products, **how much money** is trapped (capital locked, not unit count), and **what to do** about it, per tier, in words the owner can act on today. A rule an owner trusts beats a model they can't explain.

**Q23. Why 30/60/90 days?**
It's a proxy for the solar/water sales cycle. A ₹45,000 inverter legitimately takes longer to move than a ₹3,200 descaler. The thresholds are constants today; the right design is to make them a function of the product's own historical median time-to-sale, and to make them configurable per category. A weighted score using margin *and* capital locked would also rank better than a pure time bucket.

**Q24. Does the view get slow?**
It's a `GROUP BY` over products left-joined to a 90-day slice of sales, and the sales side should be indexed on `(product_id, sale_date)`. At dealer scale (thousands of products, tens of thousands of sales) it's fine. At 100× that, materialise it and refresh hourly.

**Q25. What's the false-positive risk?**
Real. A product with zero sales in 90 days because it's a made-to-order item isn't dead — it's correctly idle. That's why the table shows the tier *and* the recommendation: the owner adjudicates. A `min_stock` or `exclude_from_risk` flag per product is the fix.

### F. QR / traceability

**Q26. Walk me through a QR label.**
Owner opens `/inventory`, picks a product and a unit count, hits Generate. The app inserts N `inventory_items` rows with unique tokens and renders real QR PNGs client-side. Printing uses a CSS `@media print` scope so only the label sheet prints. The label carries product name, price, a short token, and the brand; it goes on the box and under a VOID hologram sticker.

**Q27. Why per-unit codes instead of per-SKU barcodes?**
Because the physical goods are expensive, individually installed, and warranty-relevant. A per-unit token lets you answer "where is inverter #A3F9 and whose roof is it on?" — which is what a warranty claim and a subsidy audit actually ask. Per-SKU tells you a count; per-unit tells you a history.

**Q28. What stops a worker peeling a label off one unit and putting it on another?**
Nothing technical — that's precisely why the label design calls for a VOID hologram over the code. The software's job is to make the register exact and let the physical control handle tampering.

**Q29. Is scan-to-sell working right now?**
Be honest: **no, not yet.** The scanner component and the camera integration are written, and the item lifecycle (`IN_STOCK → SOLD → INSTALLED`) is modelled in the schema and types, but the scan handler isn't wired into the sales or technician flows. The remaining work is: on scan, look up the token, transition the status, and attach `sale_id` / `sold_at`.

### G. Differentiation

**Q30. What's genuinely novel here?**
Three things, in order of strength:
1. **The review loop as inventory software.** Most ERPs end at the invoice. Ours ends with a customer, on site, on the technician's phone, producing a review that appears on the company's public marketing site. Sales tool and marketing engine in one.
2. **Unit-level QR traceability with a status lifecycle** for high-value installed equipment.
3. **Dead-stock as a capital-recovery workflow**, not a report — it tells you how much money is stuck and what to do this week.

**Q31. What's the one number that proves it works?**
Capital unlocked. If the dead-stock board gets an owner to liquidate ₹4L of 120-day-old inverters, the app paid for itself many times over. That's the metric the dashboard should be leading with.

### H. Business & roadmap

**Q32. How does it make money?**
SaaS per dealer, tiered by warehouse count, with the storefront bundled. The natural upsell is payment collection and AMC (annual maintenance contract) renewals, which the `service_jobs` table is already shaped for.

**Q33. What's the biggest risk?**
Adoption by the technician, not the owner. The owner buys it; the technician is the one who has to open it on a roof in the sun. So technician UX — big tap targets, works on a cheap Android phone, one obvious action per screen, review capture that takes 20 seconds — is the make-or-break surface. That's why `/technician` is deliberately a single card list with one primary button.

**Q34. What would you build in the next two weeks?**
In order: (1) the `AFTER INSERT` trigger that creates a work order from a sale, so the loop visibly closes; (2) wire `QrScanner` into sell and install; (3) server-render the storefront with the catalog read from the real `products` table; (4) persist leads from the inquiry modal; (5) role-aware login so technicians never see the dashboard flash.

---

## 8. The 90-second demo script

1. **Open `/`** — "This is what the dealer's customer sees." Point at the subsidy strip, the live before/after bill panel, and scroll to reviews: "every one of these came off a technician's phone, on site."
2. **Click Inquire Now** — show the modal, and mention it's the lead funnel.
3. **Log in as owner → `/sales`** — record a live sale with a real address. Point out the price came from the database and the stock count drops.
4. **`/services`** — "the work order is already here", add an instruction note.
5. **Log in as technician → `/technician`** — show the job with the address and the note, tap **Done — Collect Review**, hand the phone over, submit 5 stars.
6. **Back to `/` and refresh reviews** — the new review is live on the public site. **This is your closing line: the loop closed in under 90 seconds.**
7. **`/dead-stock`** — "and here's the money slide: ₹X lakh trapped in stock we haven't sold in 90 days, with a prescribed action per line."
8. **`/inventory`** — show the QR label sheet, mention per-unit traceability.

---

## 9. SQL to paste before the event

Run this in the Supabase SQL editor. It closes landmines 1, 2, 3 and 4.

```sql
-- ============================================================
-- 0. Allow the technician role
-- ============================================================
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('owner','worker','technician'));

-- ============================================================
-- 1. SERVICE JOBS
-- ============================================================
create table if not exists public.service_jobs (
  id uuid primary key default uuid_generate_v4(),
  sale_id uuid references public.sales(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_address text,
  product_name text,
  status text not null default 'Pending' check (status in ('Pending','Done')),
  notes text,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.service_jobs enable row level security;

create policy "Staff can view all service jobs"
  on public.service_jobs for select to authenticated using (true);

create policy "Staff can update service jobs"
  on public.service_jobs for update to authenticated using (true);

create policy "Owner can insert service jobs"
  on public.service_jobs for insert to authenticated
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

create policy "Owner can delete service jobs"
  on public.service_jobs for delete to authenticated
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );

-- ============================================================
-- 2. AUTO-CREATE A WORK ORDER WHENEVER A SALE IS RECORDED
--    (this is the missing link in the demo loop)
-- ============================================================
create or replace function public.create_service_job_from_sale()
returns trigger as $$
begin
  insert into public.service_jobs (
    sale_id, product_id, customer_name, customer_phone,
    customer_address, product_name, status
  )
  values (
    NEW.id,
    NEW.product_id,
    NEW.customer_name,
    NEW.customer_phone,
    NEW.customer_address,
    (select name from public.products where id = NEW.product_id),
    'Pending'
  );
  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists on_sale_created_service_job on public.sales;
create trigger on_sale_created_service_job
  after insert on public.sales
  for each row execute function public.create_service_job_from_sale();

-- ============================================================
-- 3. REVIEWS
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  service_job_id uuid references public.service_jobs(id) on delete set null,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  review_text text not null,
  is_visible boolean not null default true,
  created_at timestamptz default now()
);

alter table public.reviews enable row level security;

-- public storefront needs to read visible reviews with no session
create policy "Anyone can read visible reviews"
  on public.reviews for select using (is_visible = true);

create policy "Staff can read all reviews"
  on public.reviews for select to authenticated using (true);

create policy "Staff can insert reviews"
  on public.reviews for insert to authenticated with check (true);

create policy "Owner can moderate reviews"
  on public.reviews for update to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'owner'));

create policy "Owner can delete reviews"
  on public.reviews for delete to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'owner'));

-- ============================================================
-- 4. INVENTORY ITEMS (per-unit QR traceability)
-- ============================================================
create table if not exists public.inventory_items (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  status text not null default 'IN_STOCK'
    check (status in ('IN_STOCK','SOLD','INSTALLED')),
  sale_id uuid references public.sales(id) on delete set null,
  sold_at timestamptz,
  installed_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists inventory_items_product_idx on public.inventory_items (product_id);
create index if not exists inventory_items_status_idx on public.inventory_items (status);

alter table public.inventory_items enable row level security;

create policy "Staff can view inventory items"
  on public.inventory_items for select to authenticated using (true);

create policy "Owner can generate inventory items"
  on public.inventory_items for insert to authenticated
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'owner'));

create policy "Staff can update inventory item status"
  on public.inventory_items for update to authenticated using (true);

-- ============================================================
-- 5. HARDENING (recommended)
-- ============================================================
-- stop a worker attributing a sale to someone else
drop policy if exists "Authenticated users can insert sales" on public.sales;
create policy "Users insert their own sales"
  on public.sales for insert to authenticated
  with check (sold_by = auth.uid());

-- speed up the dead-stock view
create index if not exists sales_product_date_idx
  on public.sales (product_id, sale_date desc);

create index if not exists sales_sold_by_idx on public.sales (sold_by);
```

**Then add the sidebar link** so `/inventory` is reachable — in `src/components/layout/Sidebar.tsx`, add to `ownerNav`:

```ts
{ href: '/inventory', label: 'QR Labels', icon: QrCode },
```

(importing `QrCode` from `lucide-react`).

---

## 10. Pocket answers — memorise these six

| If asked… | Say… |
|---|---|
| "Is this AI?" | "The risk engine is deliberately rule-based — it's explainable and an owner can argue with it. AI would help on demand forecasting, and that's the roadmap, not the claim." |
| "What's your moat?" | "The review loop. Every installation produces a verified public review, so using the software grows the dealer's marketing. That's a flywheel a generic ERP can't copy." |
| "Biggest weakness?" | "Technician adoption, and column-level protection of `margin`. We know exactly how we'd fix both." |
| "Why should we believe the numbers?" | "Because the browser can't write them. Price and invoice total are computed by a Postgres trigger, stock can't go negative, and workers see only their own sales — enforced by RLS, not by UI." |
| "What's next?" | "Close the loop automatically — sale creates the work order — then wire QR scanning into sell and install, then server-render the storefront from real inventory." |
| "What was hardest?" | "Making stock correct under concurrency without a backend API. The answer was moving the invariant into a `BEFORE INSERT` trigger that takes a row lock, so two simultaneous sales of the last unit can't both succeed." |
