# SplitShare — AI-Powered Shared Bill Splitter

A full-stack household expense management application built for the **SDE Intern Assignment: Shared Bill Splitter**. Create homes, add members, split expenses accurately, record settlements, scan receipts with AI, visualize spending and export financial reports.

## Live application

| Service | Link |
| --- | --- |
| Latest frontend deployment | [Open SplitShare](https://fe3cbd98.splitshare-eg7-6dn.pages.dev/) |
| Expected stable Pages URL | [Production frontend](https://splitshare-eg7-6dn.pages.dev/) |
| Backend | [Cloudflare Worker](https://bill-splitter-api.surajit9830debnath.workers.dev) |
| Health check | [GET /api/health](https://bill-splitter-api.surajit9830debnath.workers.dev/api/health) |

> Demo only: authentication and home-level authorization are not implemented. Do not enter sensitive financial information or modify other users' records. Links are deployment addresses supplied during development; current availability and the stable Pages alias should be verified before submission.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Data flow](#data-flow)
- [Database design](#database-design)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Local setup](#local-setup)
- [Testing and quality](#testing-and-quality)
- [Deployment](#deployment)
- [Limitations and roadmap](#limitations-and-roadmap)

## Features

### Core assignment

- Create households and add members in deterministic joining order.
- Create bills and automatically allocate equal shares using integer USD cents.
- Distribute remainder cents to the earliest joined members.
- Persist bills and shares atomically using D1 batch operations.
- Record individual settlements with idempotency keys and conditional database updates.
- Calculate outstanding balances across all unpaid shares.
- Display bills, individual shares, loading, empty and error states.
- Keep a share unpaid in the UI when a payment request fails; support retry.

### Additional features

- Search and paginate home cards; delete a home and its associated records after confirmation.
- Manual bill entry with split preview and AI-assisted receipt upload.
- Gemini multimodal receipt extraction with title, total and currency detection.
- Convert supported foreign currencies to USD using an exchange-rate service.
- Financial analytics: expense totals, paid and outstanding amounts, settlement percentage, member contributions and bill breakdown.
- Recharts donut and bar charts; four CSV report options (complete, bills, members, payments).
- Responsive Tailwind CSS interface and reusable modal components.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, TanStack Router, TypeScript |
| Styling and icons | Tailwind CSS, Lucide React |
| Charts | Recharts |
| REST API | Hono, TypeScript |
| Runtime | Cloudflare Workers |
| Database | Cloudflare D1 (SQLite), SQL migrations |
| AI | Google Gemini API |
| FX | ExchangeRate-API open endpoint |
| Testing | Vitest, Cloudflare Vitest plugin, jsdom, React Testing Library |
| Code quality | Biome, TypeScript compiler |
| Workspace | pnpm |
| Frontend hosting | Cloudflare Pages |

## Architecture

```mermaid
flowchart TD
    U[User browser] --> W[React frontend / Cloudflare Pages]
    W --> H[Hooks and API service]
    H -->|HTTPS JSON or multipart| A[Hono / Cloudflare Workers]
    A --> R[Homes and bills routes]
    R --> D[(Cloudflare D1)]
    A --> O[Receipt extraction route]
    O --> G[Gemini API]
    O --> F[Exchange-rate API]
    H --> V[Analytics utilities and Recharts]
    V --> C[Client-side CSV export]
```

The frontend owns presentation, request state and report generation. The API owns validation, authoritative splitting, settlement rules and database writes. AI and exchange-rate requests are made server-side; the Gemini key is never bundled into the frontend.

## Data flow

### 1. Create a home and add members

```mermaid
sequenceDiagram
    actor U as User
    participant W as React
    participant A as Hono
    participant D as D1
    U->>W: Enter home name
    W->>A: POST /api/homes
    A->>A: Validate name and generate ID
    A->>D: Insert home
    D-->>A: Success
    A-->>W: 201 Home
    U->>W: Add member
    W->>A: POST /api/homes/:homeId/members
    A->>D: Check home and insert member
    D-->>A: Success with join order
    A-->>W: 201 Member
    W->>A: Refresh home data
```

### 2. Create and split a bill

```mermaid
flowchart TD
    A[Manual entry or reviewed receipt] --> B[Convert USD input to integer cents]
    B --> C[POST home bills]
    C --> D{Valid amount and existing home?}
    D -->|No| E[JSON error]
    D -->|Yes| F[Read members by join order]
    F --> G{At least one member?}
    G -->|No| E
    G -->|Yes| H[Compute base share and remainder]
    H --> I[Prepare bill and share inserts]
    I --> J[Atomic D1 batch]
    J --> K[201 bill with shares]
    K --> L[Refresh bills and balances]
```

The server calculates `base = Math.floor(totalCents / memberCount)` and `remainder = totalCents % memberCount`. Member at index `i` receives `base + (i < remainder ? 1 : 0)` cents.

Example: $10.00 divided among three members in joining order:

| Member | Share in cents | USD |
| --- | ---: | ---: |
| First | 334 | $3.34 |
| Second | 333 | $3.33 |
| Third | 333 | $3.33 |
| **Total** | **1000** | **$10.00** |

Existing shares are not recalculated when a new member joins. A bill's membership is determined at creation. The frontend preview is informational; the server is authoritative.

### 3. Payment and idempotency

```mermaid
sequenceDiagram
    actor U as User
    participant W as React
    participant A as Hono
    participant D as D1
    U->>W: Mark share as paid
    W->>W: Generate or reuse idempotency key
    W->>A: POST share pay with key
    A->>D: UPDATE only if paid_at IS NULL
    A->>D: SELECT share and stored key
    alt Share missing
        A-->>W: 404
    else Stored key differs
        A-->>W: 409 Conflict
    else Stored key matches
        A-->>W: 200 share with original paidAt
        W->>W: Update share and outstanding balance
    end
    Note over W: On failure show error and do not mark paid locally
```

The conditional SQL update prevents two different payment keys from settling the same share twice. Replaying the winning key returns the original result. The frontend prevents duplicate in-flight requests and retains retry keys for the lifetime of the mounted payment hook. This records settlements; it does not transfer money.

### 4. AI receipt scanning and currency conversion

```mermaid
flowchart TD
    A[Upload JPEG PNG or WebP] --> B[Validate image type and size]
    B --> C[POST /api/ocr/extract]
    C --> D[Gemini structured extraction]
    D --> E{Valid total and currency?}
    E -->|No| F[Show error and allow manual entry]
    E -->|Yes| G{USD?}
    G -->|Yes| I[Return USD amount]
    G -->|No| H[Fetch or reuse USD exchange rates]
    H --> I
    I --> J[Show title amount and conversion details]
    J --> K[User reviews and confirms]
    K --> L[Normal bill creation API]
```

Uploads are limited to 10 MB. Receipt extraction is assisted by AI and can be incorrect; the user must verify the result. The exchange-rate service provides rates relative to USD, so a foreign amount is divided by its currency's units-per-USD rate and rounded to cents. Rates are cached for approximately one hour. USD receipts bypass conversion. Conversion uses available current rates, not historical transaction rates. The original currency metadata is not persisted in the bill schema.

### 5. Analytics and reports

```mermaid
flowchart LR
    A[GET members bills balances] --> B[useHomeData]
    B --> C[calculateHomeAnalytics]
    C --> D[Expense summary]
    C --> E[Payment distribution]
    C --> F[Member contributions]
    C --> G[Expense breakdown]
    B --> H[CSV report generator]
    H --> I[Browser Blob download]
```

Analytics use existing API responses without a separate analytics endpoint. Total expenses are the sum of bill totals; paid and outstanding amounts are sums of paid and unpaid shares respectively. Settlement percentage is paid divided by total expenses, rounded for display. Reports escape quotes, commas and multiline values, prefix formula-like text to reduce spreadsheet injection risk, and use UTF-8 with a BOM for compatibility.

## Database design

```mermaid
erDiagram
    HOMES ||--o{ MEMBERS : contains
    HOMES ||--o{ BILLS : owns
    BILLS ||--o{ SHARES : allocates
    MEMBERS ||--o{ SHARES : owes
    HOMES {
        text id PK
        text name
    }
    MEMBERS {
        integer join_order PK
        text id UK
        text home_id FK
        text name
    }
    BILLS {
        text id PK
        text home_id FK
        text title
        integer total_cents
    }
    SHARES {
        text id PK
        text bill_id FK
        text member_id FK
        integer amount_cents
        text paid_at
        text idempotency_key
    }
```

### Integrity constraints

| Named constraint | Purpose |
| --- | --- |
| `valid_home_name` | Reject blank home names |
| `valid_member_name` | Reject blank member names |
| `valid_bill_title` | Reject blank bill titles |
| `member_home_fk`, `bill_home_fk` | Require an existing home |
| `share_bill_fk`, `share_member_fk` | Require an existing bill and member |
| `unique_bill_member` | Prevent duplicate shares for one member on a bill |
| `valid_bill_amount` | Require positive integer cents |
| `valid_share_amount` | Require nonnegative integer cents |
| `valid_payment_state` | Require payment timestamp and key to be both present or both absent |

Indexes: `idx_members_home` on `(home_id, join_order)`, `idx_bills_home` on `home_id`, and `idx_shares_member` on `member_id`. Home deletion uses a batch ordered shares → bills → members → home to preserve foreign-key integrity. Deletion is permanent.

## API reference

Base URL: `https://bill-splitter-api.surajit9830debnath.workers.dev`

All monetary API fields are integer USD cents. Errors use `{ "error": "message" }`.

| Method | Endpoint | Success | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | 200 | Health check |
| GET | `/api/homes` | 200 | List homes |
| POST | `/api/homes` | 201 | Create home |
| GET | `/api/homes/:homeId` | 200 | Read home |
| DELETE | `/api/homes/:homeId` | 200 | Delete home and dependent records |
| GET | `/api/homes/:homeId/members` | 200 | List members in joining order |
| POST | `/api/homes/:homeId/members` | 201 | Add member |
| GET | `/api/homes/:homeId/bills` | 200 | List bills with shares |
| POST | `/api/homes/:homeId/bills` | 201 | Create and split bill |
| GET | `/api/homes/:homeId/balances` | 200 | List outstanding member balances |
| POST | `/api/bills/:billId/shares/:shareId/pay` | 200 | Record share settlement |
| POST | `/api/ocr/extract` | 200 | Extract receipt and convert currency |

### Request and response examples

Create home: `POST /api/homes`

```json
{"name":"Greenwood Apartment"}
```

Response: `{"id":"home-id","name":"Greenwood Apartment"}`

Add member: `POST /api/homes/home-id/members`

```json
{"name":"Rahul"}
```

Response: `{"id":"member-id","homeId":"home-id","name":"Rahul"}`

Create bill: `POST /api/homes/home-id/bills`

```json
{"title":"Internet","totalCents":1000}
```

Example response for a home with one member:

```json
{"id":"bill-id","homeId":"home-id","title":"Internet","totalCents":1000,"shares":[{"id":"share-id","memberId":"member-id","amountCents":1000,"paidAt":null}]}
```

Pay share: `POST /api/bills/bill-id/shares/share-id/pay` with header `Idempotency-Key: unique-client-generated-key`. No JSON body is required.

```json
{"id":"share-id","memberId":"member-id","amountCents":1000,"paidAt":"2026-11-28T10:00:00.000Z"}
```

Balances: `GET /api/homes/home-id/balances`

```json
{"balances":[{"memberId":"member-id","name":"Rahul","outstandingCents":0}]}
```

Read endpoints return `{homes:[...]}`, `{members:[...]}`, `{bills:[...]}` or a single home object as appropriate. Delete returns `{message,id}`. Receipt extraction accepts multipart form data with a `file` field and returns `title`, `amount`, `currency` and `conversion` metadata (original amount/currency, converted amount/currency, exchange rate and rate update time).

### Error handling

| Status | Meaning |
| --- | --- |
| 400 | Invalid request or missing idempotency key |
| 404 | Home, bill, share or route not found |
| 409 | Share already paid using a different key |
| 413 | Receipt upload too large |
| 422 | Invalid bill total, no members, or unusable receipt extraction |
| 500 | Internal error or missing server configuration, as applicable |
| 502 | External AI or exchange-rate service failure |

## Project structure

The following is the intended structure after the feature additions; generated files and minor layout components are omitted.

```text
sde-intern-task-002/
├── api/
│   ├── migrations/0001_init.sql
│   ├── src/
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── routes/{homes,bills,ocr}.ts
│   │   ├── services/{gemini,currency}.ts
│   │   └── utils/{split,validation}.ts
│   ├── test/
│   │   ├── homes.test.ts
│   │   ├── bills.test.ts
│   │   ├── payments.test.ts
│   │   └── helpers.ts
│   ├── wrangler.jsonc
│   └── vitest.config.ts
├── web/
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/   # HomeCard, BillList, BillCard, ShareRow
│   │   │   ├── forms/       # CreateHome, AddMember, CreateBill, UploadBill, DeleteHome
│   │   │   ├── analytics/   # AnalyticsDashboard, ExpenseSummary, PaymentChart,
│   │   │   │                # MemberContribution, ExpenseBreakdown, ExportReport
│   │   │   └── ui/          # Modal, Loading, ErrorState
│   │   ├── hooks/{useHomeData,useSharePayment}.ts
│   │   ├── routes/{__root,index}.tsx
│   │   ├── services/{api,ocr}.ts
│   │   ├── types/index.ts
│   │   ├── utils/          # amount, currency, split, analytics, export + tests
│   │   ├── test/setup.ts
│   │   ├── index.css
│   │   └── main.tsx
│   ├── vite.config.ts
│   └── vitest.config.ts
├── biome.json
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── README.md
```

## Local setup

### Prerequisites

- Node.js compatible with the repository's Vite and Wrangler versions (use a current supported Node LTS).
- pnpm, Git and a Cloudflare account for remote deployment.
- Gemini API key for optional receipt scanning.

Clone your repository, enter its root and run:

```bash
pnpm install
```

If dependency build scripts are blocked, run `pnpm approve-builds` and approve required trusted dependencies such as `esbuild` and `workerd`.

Create `api/.dev.vars` (never commit it):

```dotenv
GEMINI_API_KEY=your_private_key
GEMINI_MODEL=gemini-flash-latest
```

Use a Gemini model supported by your account. Manual bill entry does not require a Gemini key.

For local development, `web/.env.development` may contain `VITE_API_URL=`. Vite proxies `/api` to `http://localhost:8787`. Start both applications:

```bash
pnpm dev
```

The API dev script applies local D1 migrations automatically. Frontend: http://localhost:5173. Backend health: http://localhost:8787/api/health.

## Testing and quality

```bash
pnpm check:fix
pnpm check
pnpm typecheck
pnpm test
pnpm --filter bill-splitter-web test
pnpm build
```

The original root `pnpm test` script runs the API tests only. Run the frontend test script separately after adding the frontend Vitest configuration and test script. Backend tests run in the Workers runtime with local D1 migrations; frontend utility tests use Vitest.

| Suite | Test count |
| --- | ---: |
| Backend homes, bills and payments | 24 previously reported passing |
| Amount, currency and split utilities | 32 planned/provided |
| Analytics utilities | 19 provided |
| CSV utilities | 23 provided |
| Total if all supplied tests are retained | 98 expected |

The latest combined suite has not been independently executed. Do not interpret expected counts as a verified pass result.

### Required edge cases

| Case | Handling |
| --- | --- |
| Home without members | Reject bill creation with 422 |
| Zero, negative or fractional cents | Reject with 422 |
| Uneven division | Distribute remainder in join order |
| Repeated payment key | Return original successful settlement |
| Concurrent different payment keys | Conditional update allows only one settlement |
| Missing bill or share | Return 404 |
| Slow or failing API | Loading/error UI; retry; no optimistic paid status |

Manually verify receipt scanning, conversion, modal navigation, chart rendering, CSV downloads, responsive layout and failed-payment behavior before release.

## Deployment

### Backend: Cloudflare Workers and D1

The existing Worker is `bill-splitter-api` and the D1 database is `bill-splitter`, bound as `DB` in `api/wrangler.jsonc`. For a new account, create a D1 database with `wrangler d1 create bill-splitter` and configure the returned database ID before deploying. Do not replace the existing database ID when updating an existing deployment.

```bash
cd api
pnpm exec wrangler login
pnpm exec wrangler d1 migrations list bill-splitter --remote
pnpm exec wrangler d1 migrations apply bill-splitter --remote
pnpm exec wrangler secret put GEMINI_API_KEY
pnpm exec wrangler secret put GEMINI_MODEL
pnpm exec wrangler deploy
```

Set secrets only when missing or changing them. Inspect names with `pnpm exec wrangler secret list`. Monitor logs with `pnpm exec wrangler tail`. Review migrations before applying to production.

Configure Hono CORS to allow the actual frontend origins, including `https://fe3cbd98.splitshare-eg7-6dn.pages.dev` and the stable production alias if confirmed. Allow `GET`, `POST`, `DELETE`, `OPTIONS`, and headers `Content-Type` and `Idempotency-Key`. CORS is not authentication.

### Frontend: Cloudflare Pages

Create `web/.env.production`:

```dotenv
VITE_API_URL=https://bill-splitter-api.surajit9830debnath.workers.dev
```

Do not append `/api`; the frontend service adds it. Never expose server secrets through `VITE_` variables.

From the repository root:

```bash
cd web
pnpm build
pnpm dlx wrangler pages deploy dist --project-name splitshare-eg7-6dn --branch main
```

Confirm the Pages project name and production branch in the Cloudflare dashboard. Reuse the existing project rather than creating another one. If a deployment-specific origin changes, update the backend CORS allowlist as needed. Verify the health endpoint and test the frontend using disposable demo records.

## Limitations and roadmap

- No authentication, authorization or household isolation: the public demo is not suitable for real financial records.
- Payment actions record settlement status only; no payment gateway or money transfer is integrated.
- Receipt images are sent to Gemini; avoid uploading sensitive documents. AI extraction and exchange rates can be inaccurate or unavailable.
- Add rate limiting and abuse controls to the public OCR endpoint before real-world use.
- Idempotency retry keys currently persist in the mounted frontend hook, not across browser reloads.
- Integer-cent calculations avoid ordinary floating-point splitting errors, but very large aggregate totals require additional bounds or arbitrary-precision handling.
- Rounded settlement percentages may display 100% with a tiny outstanding balance; use the actual outstanding amount to determine monetary settlement.
- Bill creation timestamps are not stored, so historical monthly trend charts are not supported.
- CSV formula escaping is a mitigation, not a universal guarantee across spreadsheet applications.
- Future work: secure accounts and household permissions, invitations, recurring bills, reminders, improved audit history, and browser-level integration tests.

## Assignment submission notes

The original assignment prioritizes correctness, safety, clear TypeScript and passing tests over feature count. The core API and payment behavior should remain the focus of the demonstration. Explain the named database constraints, exact-cent split algorithm, conditional payment update, retry behavior and loading/error handling in the required short video.

**Author:** Surajit Debnath

**Acknowledgements:** Cloudflare, Hono, React, TanStack Router, Google Gemini, Recharts and [ExchangeRate-API](https://www.exchangerate-api.com/).
