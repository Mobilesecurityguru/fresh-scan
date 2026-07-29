# Build-in-Public Series — enable → review → security-scan → publish

Content arc documenting **one real integration** end to end: taking FreshTrack from a
private Lovable project to a publicly published app with a hosted MCP server, and showing
what Lovable's automated security scan surfaced along the way.

This is play #1 of the [Top 12 MCP/Lovable plays](https://linear.app/mobilesecurityguru/issue/GRO-42)
(GRO-49). The security-review angle is what makes it non-generic: most build-in-public
posts show the happy path. We show the scan output — the paywall-bypass, data-exposure,
and bulk-access checks — and how each was handled before publish.

## The arc (four beats)

| Beat | What the audience sees | Proof asset |
|------|------------------------|-------------|
| **1. Enable** | Turning on agent integrations / MCP for a live app | Screenshot: Lovable agent-integrations toggle |
| **2. Review** | Reading the diff before shipping — what the MCP actually exposes | Screenshot: the exposed tools + their scopes |
| **3. Security-scan** | The automated scan at publish, findings and fixes | Screenshots in [`security-scan-findings.md`](./security-scan-findings.md) |
| **4. Publish** | Going live + distributing the MCP link (no discovery directory) | Screenshot: published URL + MCP link in Claude/ChatGPT |

## Deliverables in this folder

- [`friday-brief.md`](./friday-brief.md) — the long-form Friday Brief post (newsletter / blog).
- [`linkedin-carousel.md`](./linkedin-carousel.md) — slide-by-slide carousel copy (8 slides).
- [`security-scan-findings.md`](./security-scan-findings.md) — the deep-scan findings write-up,
  grounded in FreshTrack's real surfaces, with a screenshot capture checklist.

## Why FreshTrack is the right subject

It has everything the scan cares about, for real:

- A Supabase backend with RLS (`supabase/migrations/*`) → the **data-exposure** check.
- A premium tier gated in the client (`src/hooks/usePremium.ts`, `FREE_DAILY_AI_LIMIT = 3`)
  → the **paywall-bypass** check.
- No built-in rate limits or spend caps → the **bulk-access** check.
- Public privacy claims ("all food data stays on your device by default",
  `src/components/PrivacyBadge.tsx`) → a claim the scan lets us verify honestly.

## Screenshot capture checklist

Capture these once, reuse across the brief and the carousel. Redact any real user data.

- [ ] Lovable **agent-integrations** panel with MCP enabled
- [ ] The list of **exposed MCP tools** and their read-only scopes
- [ ] The **security-scan summary** at publish (pass/fail counts)
- [ ] Each **finding detail** referenced in `security-scan-findings.md`
- [ ] The **published app URL** + the MCP link pasted into Claude or ChatGPT
- [ ] One **before/after** of a fixed finding (e.g. paywall check moved server-side)

## Voice & guardrails

- Operator voice, first person, specific numbers. No "as an AI".
- Only claim what the screenshots show. If a finding wasn't fully fixed, say so and say why.
- Every scary-sounding finding gets a "here's the fix" line — teach, don't fear-sell.
