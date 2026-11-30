# Engineering decisions

## Inputs and interpretation

The supplied attachment is a challenge summary and recommended plan, not the original specification. Implementation follows that summary. These assumptions should be checked against the original brief before submission:

- “Five chosen top rated” supports entrepreneur curation through `FEATURED_PRODUCT_IDS`, with highest-rated products as the default. Configured order wins, duplicates/unknown IDs are ignored, and ranking fills gaps to five.
- Ranking is descending rating, descending review count, then ascending ID for stable ties. Featured products use all categories.
- A category's first three ranked products are its top-rated section; all remaining products appear once in the additional section.
- Search is one case-insensitive, trimmed substring across name, description and category. Empty searches have no results. There is no fuzzy matching or token expansion.
- USD is assumed because the upstream price has no currency field. Category spelling (`jewelery`) remains a stable API identifier; the UI displays “Jewellery”.
- Enquiries require a name, email and 10–3000 character message. Phone is optional. The selected product is looked up on the server and cannot be replaced with a fabricated name or price from the client.
- A successful enquiry means the SMTP server accepted it for the sales inbox. It does not guarantee final delivery or that a human has read it. No customer confirmation email is required.

## Boundaries

**React + Vite** keeps the client straightforward for the frontend-focused exercise. React Router handles the four page types. TanStack Query handles request state, caching, cancellation and query keys. The API client owns fetch and runtime response validation. Presentation tokens live in CSS variables; no UI kit is required to re-skin the app.

**Fastify** provides a small app factory and injection-based HTTP tests without opening ports. Routes are registered after the rate-limit plugin so its `onRoute` hook sees them. Zod validates inbound data and the upstream payload. Shared contracts export runtime schemas and inferred types; the production API bundles this workspace to avoid importing TypeScript at runtime.

**ProductSource** hides upstream mapping and availability behaviour. The frontend sees name, rating and reviewCount rather than the upstream title/nested rating fields. Ranking and search remain separate pure functions. A future database/CMS adapter can implement `list()` without changing the UI.

**EmailSender** separates SMTP from the request handler. Mailpit provides a free local inbox. Nodemailer can also use a production SMTP relay; an SES adapter can implement the same interface. Email is plain text, so user input is never interpreted as HTML. Sender, recipient and subject come from trusted configuration/product ID, never customer fields.

## Availability and resource use

The catalogue caches successful responses in memory for five minutes, coalesces concurrent refreshes, and limits upstream attempts to two with a 2.5-second timeout each. If both fail, a last-good snapshot is preferred over the bundled fixture. A 30-second failure backoff avoids making each visitor wait for an unavailable upstream. The UI labels fallback data; it does not silently imply that it is fresh.

The sample has 20 products, so in-memory filtering and sorting are deliberate. No pagination, search index, database, Redis or generic repository framework is needed. Production with a large catalogue would move filters/ranking/pagination into the provider query and add limits to the contract.

Bundled images make the current catalogue entirely usable without external image requests. Image routes validate basenames and read only the local asset directory. Newly added upstream image filenames show a category placeholder until assets are refreshed. A production image adapter should synchronize images to S3 or serve them through an allow-listed, size-limited proxy/CDN. Image storage is an explicit current limit rather than an arbitrary URL proxy.

## Enquiry handling and security

Input size limits, schema validation, a honeypot, route-scoped rate limiting, security headers and an explicit CORS origin are included. Requests do not log customer bodies. SMTP errors expose a generic retryable 503; the form retains values, prevents repeated submission while pending, and confirms only after acceptance.

The rate limiter is per-process and uses the socket IP. Behind the included Nginx proxy, visitors share that proxy's bucket. This is sufficient for a local challenge demo. Before public multi-instance deployment, configure precisely trusted proxy hops/IPs, use the actual client IP and a shared limiter store or AWS WAF. CORS is a browser control, not spam prevention. Rate limiting alone does not stop distributed abuse.

Enquiries are not persisted or queued; the inbox is the only record. SMTP acceptance followed by a lost HTTP response can lead to a duplicate on retry. For a real sales workflow, add durable enquiry storage, idempotency keys, an SQS outbox and worker retries. An untrusted honeypot receives the same generic confirmation without sending mail.

## AWS-compatible deployment path

The API is a stateless Node container with environment configuration, graceful shutdown and `/health`. Run it on ECS Fargate/App Runner behind HTTPS. Serve the Vite static build on S3 + CloudFront with SPA fallback and `/api` routed to the backend, or run the included Nginx container. Use SES through an adapter/SMTP relay and Secrets Manager for credentials. VPC egress must permit the selected SMTP endpoint and catalogue provider.

No cloud resources or paid services have been provisioned. Docker Compose is the local reference environment, not production infrastructure. TLS termination, trusted proxy configuration, centralized rate limiting, structured monitoring, delivery alarms and durable enquiry storage remain deployment work.

## Testing and deliberate cuts

Twenty-two automated tests cover ranking/ties, curation, search, malformed/untrusted upstream payloads, caching, concurrent refreshes, stale/fixture fallbacks, API acceptance flows, email failure, honeypot/rate limits, response headers and critical React flows. The API tests exercise the actual routing layer with replaceable source/email ports. React tests exercise customer interactions rather than CSS snapshots.

No automated Playwright suite, checkout, cart, authentication, product administration, fuzzy search, pagination, analytics, infrastructure-as-code or durable email queue was added. The brief asks for a catalogue with enquiries; these features would consume review time without closing its core acceptance criteria. Browser smoke checks and Docker/SMTP verification are recorded separately in WORK_LOG.md. Passing checks do not substitute for Gajal reading and understanding the implementation before the interview.
