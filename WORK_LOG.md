# Work log

## Actual recorded time

- Date: 30 November 2026.
- Recorded implementation start: 09:52:56 IST (04:22:56 UTC).
- Final verification/documentation timestamp: 10:31:12 IST (05:01:12 UTC).
- Measured elapsed implementation and verification: **38 minutes 16 seconds**.
- Initial attachment reading and directory inspection happened before the recorded scaffold timestamp and were not separately timed. This interval includes implementation, documentation, dependency downloads, debugging, Docker setup and verification; it is not a claim about human engineering effort or final human review. Final Git handoff follows this timestamp.

## Completed verification

- `npm run check` passed: ESLint, strict TypeScript checks, 22 tests across four test files, API bundle and Vite production build.
- Tests cover domain rules, real fixture mapping, cache and fallback behaviour, HTTP acceptance flows, enquiry errors, throttling, and critical React customer flows.
- `npm audit --omit=dev` returned **0 known runtime vulnerabilities** after upgrading Nodemailer to 10.6.1.
- `docker compose config --quiet` passed.
- Both Docker images built successfully with Node 22.23.5. Containers started using the optional corporate CA override; API health passed and Mailpit is healthy.
- Production HTTP smoke check through Nginx returned 20 **live** products and five featured products, loaded all 20 local images including the plus-sign filename, and served a product deep link as an SPA route.
- A production enquiry returned 202 and its product-specific sales email appeared in the local Mailpit inbox. SMTP delivery was rechecked after the Nodemailer upgrade.
- Browser checks covered home, product details, search navigation (`cotton` returned four matches), enquiry success, and narrow/wide layouts. No automated browser suite or full accessibility audit was run.
- The local host has Node 20.19, so its npm commands emitted the expected engine warning; the supported Node 22 runtime was verified in the production containers.
- The production build emits upstream Zod pure-annotation warnings; builds succeed. These are bundler annotations in the dependency, not type or test failures.

## Environment issues resolved

- Sandboxed network access could not reach npm, so dependency downloads were run with authorized network access.
- Docker Desktop was initially stopped and was started for container verification.
- The corporate TLS proxy certificate was missing from container trust. An existing trusted public CA bundle was supplied through an optional BuildKit/runtime secret. TLS certificate verification remained enabled. The certificate is outside the repository.
- Development servers and the stalled initial npm install were stopped. The production Docker app and local Mailpit inbox remain running for review.

## Submission status

- Local feature branch: `codex/curio-catalogue`, based on an initial `main` commit.
- Source, tests, Docker configuration, README, DECISIONS.md, AI_USAGE.md, CLAUDE.md and this work log are included.
- The initial implementation was local. On a subsequent publication request, the user provided `gajalchouhan/curio-catalogue` and completed GitHub authentication. Both `main` and `codex/curio-catalogue` were pushed, and [PR #1](https://github.com/gajalchouhan/curio-catalogue/pull/1) was opened into `main` and left open. The first feature-branch CI run passed.
- Gajal's own code review and interview preparation remain outstanding; no human review is claimed.
