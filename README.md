# ScamBrake

**Pause. Verify. Stop scams before you pay or share an OTP.**

ScamBrake is a mobile-first web app designed for everyday users in India to verify suspicious phone numbers, UPI IDs, links, SMS/WhatsApp messages, and screenshots in calm, plain language before taking action.

## Features

- **Home Quick Scan**: Inline scan input with 3 one-click Indian scam examples (`Fake Bank KYC SMS`, `Digital Arrest Call`, `UPI Refund Scam`), reusable Result Card, and a live community report counter.
- **Check a Number**: Normalized lookup (`+91` / `0` / spaces / dashes / URL formatting) against the shared `scambrake_reports` store.
- **AI Scam Detector**: Analyses pasted messages and uploaded screenshots using Gemini (`gemini-2.5-flash`) through a server-side proxy (`/api/analyze`), with an automatic keyword-based fallback.
- **Report a Scam & Community Reports**: Submit new phone numbers, UPI IDs, or links (with preview-only screenshot support) and filter/search community reports.
- **How to Use & Stay Safe**: Plain-language 4-step guide, 5 protection cards, and quick access to India's National Cyber Crime Helpline (`1930` / `cybercrime.gov.in`).

## Scripts

- `npm run dev` — Start the Express + Vite development server on port `3000`.
- `npm run build` — Build the production frontend bundle (`dist/`).
- `npm start` — Run the production server (`node server.ts`).
- `npm test` — Run Vitest unit, API, and React UI integration tests.
- `npm run lint` — Type-check the codebase with `tsc --noEmit`.

## Environment Variables

Configure `GEMINI_API_KEY` in the server environment (or AI Studio **Settings > Secrets**). If `GEMINI_API_KEY` is unset, ScamBrake automatically falls back to its local keyword analyzer so all flows continue working without errors.
