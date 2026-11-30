# Curio catalogue

A small product catalogue built for the AI-Native Engineer challenge. React + TypeScript client, Fastify + TypeScript API, and a local Mailpit sales inbox.

## Run locally

**Recommended: Docker Desktop running, then:**

```sh
docker compose up --build
```

- App: http://localhost:5173
- Mailpit inbox: http://localhost:8025
- API health: http://localhost:3001/health

No account, secrets or paid services are needed. The first build downloads dependencies and images. Subsequent starts use cached layers. Product data has a bundled fallback; all 20 sample product images are bundled too. Mailpit captures emails locally and does not deliver them to external inboxes.

For a deterministic catalogue without upstream calls:

```sh
CATALOG_SOURCE=fixture docker compose up --build
```

Stop with `docker compose down` (captured email is ephemeral).

### Development with hot reload

Use Node **22.12+** (`nvm use`) and npm 10+:

```sh
npm ci
cp .env.example .env
docker compose up -d mailpit
npm run dev
```

The browser uses Vite on port 5173, which proxies `/api` to Fastify on port 3001. The app can be browsed without Mailpit; enquiry submission correctly reports failure until SMTP is available. Set `CATALOG_SOURCE=fixture` in `.env` for fully offline catalogue development after installation.

```sh
npm run check       # ESLint, TypeScript, 22 tests, production builds
npm run test        # domain, adapter, API and React flow tests
npm run build       # bundled API + Vite static build
npm run format      # format source and docs
```

### Corporate proxy certificates

If Docker dependency downloads fail with `SELF_SIGNED_CERT_IN_CHAIN`, supply your already-trusted company **public CA certificate** as a build/runtime secret:

```sh
DOCKER_CA_FILE=/absolute/path/company-ca.pem docker compose -f compose.yaml -f compose.ca.yaml up --build
```

The optional override augments Node's certificate trust. It does not disable TLS checks or bake certificates into images. Keep this machine-specific certificate outside the repository. Ordinary networks use the default command without the override.

## Try the acceptance flows

1. Home shows exactly five featured products. With no curation configured, these are the five highest rated (review count breaks ties).
2. Open a category: the top three appear first, followed by the remaining category products without duplicates.
3. Search `cotton`: every result matches a product name, description or category. Search `unlikely-search-xyz` for an empty state.
4. Click a product to view its description, price and rating.
5. Send an enquiry with a name, valid email and at least ten message characters. The page shows “Thank you” after SMTP accepts the message. Open Mailpit to inspect the sales email.

## Structure

```text
apps/web                 React pages, query hooks, API client, CSS tokens
apps/api/src/domain      Ranking/search rules and ProductSource/EmailSender ports
apps/api/src/adapters    Fake Store mapping/cache and SMTP email implementation
apps/api/src/fixtures    Recorded 20-product upstream snapshot
apps/api/src/assets      Bundled product images, served by the API
packages/contracts       Zod schemas and inferred API types
```

```text
Browser → React → /api → Fastify → CatalogueService → ProductSource → Fake Store
                               └→ enquiry validation → EmailSender → SMTP/Mailpit
```

The browser never requests Fake Store endpoints or images. The frontend consumes our own product shape, and all API responses are runtime-validated in the client.

## API

| Method | Route                                | Behaviour                                                       |
| ------ | ------------------------------------ | --------------------------------------------------------------- |
| GET    | `/health`                            | Process liveness; does not depend on SMTP/upstream availability |
| GET    | `/api/products?featured=true`        | Up to five curated products, filled from the ranking            |
| GET    | `/api/products?category=electronics` | Exact category, ranked descending                               |
| GET    | `/api/products?q=cotton`             | Case-insensitive substring search, ranked descending            |
| GET    | `/api/products/:id`                  | Product details, 404 if absent                                  |
| GET    | `/api/categories`                    | Sorted distinct category names                                  |
| GET    | `/api/images/:file`                  | Bundled product image, no arbitrary URL fetching                |
| POST   | `/api/enquiries`                     | Validates, sends sales email, then returns 202                  |

Product lists also return `source: live | stale | fixture`. Invalid input returns 400, unknown products 404, excessive enquiries 429 and SMTP unavailability 503. Example payload:

```json
{
  "productId": 1,
  "name": "Test Customer",
  "email": "customer@example.test",
  "phone": "",
  "message": "Could you confirm availability?",
  "website": ""
}
```

`website` is a honeypot and should remain empty. Enquiries are limited to five per IP per minute. The server uses plain-text email and fixed headers; user input is never inserted into SMTP headers or HTML.

## Configuration

See `.env.example`. `FEATURED_PRODUCT_IDS=3,12,5,18,11` selects the featured order; duplicates and unknown IDs are ignored, then the remaining places are filled by rating. `CATALOG_TTL_MS` defaults to five minutes. Cold upstream failure falls back to the bundled fixture after two 2.5-second attempts; failure after a successful fetch serves the last successful snapshot. Failed refreshes back off for 30 seconds.

Compose intentionally uses Mailpit and development addresses. Configure a real SMTP server through environment variables for deployment; set `SMTP_SECURE=true` for implicit TLS (normally port 465), or use port 587 with STARTTLS. Keep credentials in a secret store.

## Scope and submission

See [DECISIONS.md](DECISIONS.md) for assumptions, deployment considerations and limits, [AI_USAGE.md](AI_USAGE.md) for the AI audit trail, and [WORK_LOG.md](WORK_LOG.md) for measured implementation time. [CLAUDE.md](CLAUDE.md) contains repository guidance; Claude was not used for this implementation.

Source repository: [gajalchouhan/curio-catalogue](https://github.com/gajalchouhan/curio-catalogue). The implementation is on `codex/curio-catalogue`, with [PR #1](https://github.com/gajalchouhan/curio-catalogue/pull/1) into `main` intentionally left open for challenge review.

## Data attribution

Product descriptions, prices, ratings and images are a development snapshot of the public [Fake Store API](https://fakestoreapi.com/products), retrieved on 30 November 2026. They are demonstration data. Refresh the fixture and bundled images together when changing the snapshot; newly introduced upstream image filenames otherwise use the UI's category placeholder.
