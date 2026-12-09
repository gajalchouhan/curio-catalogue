# Repository guidance

This file is included for the challenge submission. It is usable by any coding assistant; its presence does not mean Claude authored the project.

- Use Node 22.12+ and npm workspaces. Install with `npm ci`.
- Run `npm run check` before handing off functional changes.
- Keep Fake Store payloads in the API adapter and recorded fixture. Never call Fake Store from the client.
- Put ranking/search in the domain, request/response schemas in `packages/contracts`, and network access in adapters/API clients.
- Preserve `ProductSource` and `EmailSender` seams. Avoid adding generic layers without a concrete need.
- Keep user input out of email headers and HTML. Confirm enquiry success only after SMTP acceptance.
- Preserve loading, empty, failure and success states, field labels, keyboard focus and responsive layouts.
- Theme with existing CSS tokens. Keep assets local and document how they are refreshed.
- Never commit `.env`, secrets, tokens or real customer enquiries.
- Record assumptions and trade-offs in DECISIONS.md and meaningful AI corrections in AI_USAGE.md.
- Do not fabricate test results, time spent, human review or PR completion.
