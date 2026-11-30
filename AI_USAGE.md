# AI usage

## Tools and attribution

Implementation was produced by OpenAI Codex (GPT-6-based coding agent) in the Codex desktop app, with shell tools, Context7 library documentation, a browser preview and Docker. No subagents were used. Claude was not used; `CLAUDE.md` is included because the supplied submission checklist asks for it.

The supplied attachment already contained an AI-written challenge summary and proposed architecture. Its specific originating model is unknown. It was treated as planning input, not as evidence that the original challenge had been independently inspected.

## Prompts and implementation directives

The actual user instruction was **“create new project here”**, together with the attached challenge summary. The following are the key directives extracted from that attachment and applied during implementation, not additional verbatim user prompts:

1. Build React + TypeScript and a Node/Fastify backend with a shared Zod contract; keep the browser behind the API.
2. Isolate the product source, visual theme and email provider so each can be changed independently.
3. Implement five featured products, ranked category sections, matching-only search, product details and a sales enquiry email with a thank-you state.
4. Use free local Mailpit, Docker Compose, an environment example, tests and CI.
5. Document assumptions, deliberate scope cuts, actual time and AI involvement honestly.

Context7 queries checked Fastify app/testing patterns and Vite configuration/runtime requirements. The public Fake Store catalogue and images were fetched as real development fixtures. Documentation starting points: [Fastify testing](https://fastify.dev/docs/latest/Guides/Testing/) and [Vite server options](https://vite.dev/config/server-options.html).

## AI mistakes caught during verification

- **An over-restrictive image filename check rejected `+`.** One of the 20 actual upstream image filenames contains plus signs. Running the adapter tests with the real snapshot exposed the error before the catalogue could render. The validator now permits plus signs while still rejecting paths and arbitrary image origins.
- **Registering rate-limited routes before the plugin's `onRoute` hook was installed silently bypassed throttling.** The API test expected 429 on the second request with a limit of one and instead received 202. Routes now register in a plugin after the rate-limit plugin. The test passes and remains as a regression check.
- **An assumed tsup CLI flag was invalid.** The first production build rejected `--no-external`. The setting was moved to typed `tsup.config.ts` as `noExternal: ['@curio/contracts']`, then the build was rerun. This ensures production runs JavaScript without relying on workspace TypeScript imports.
- **Two Vite major versions caused incompatible plugin types.** Typechecking exposed the mismatch, and the web toolchain was aligned to Vite 7 with a lockfile update.

- **The initially selected Nodemailer major was outdated.** A final runtime dependency audit reported advisories. Nodemailer was upgraded to 10.6.1, the complete checks and container build were repeated, and the runtime audit then returned zero known vulnerabilities. The actual SMTP flow was rechecked after the upgrade.

## Responsibility and review

Codex authored the implementation, tests, styling and documentation. Tests and tools provided feedback; their coverage and limits are recorded in WORK_LOG.md. No claim is made that Gajal has reviewed every line or completed the interview preparation. That human review remains necessary before presenting this as owned work. On a subsequent request, Codex pushed the local branches to the user-provided GitHub repository after the user completed browser authentication, then opened [PR #1](https://github.com/gajalchouhan/curio-catalogue/pull/1) into `main` and left it open.
