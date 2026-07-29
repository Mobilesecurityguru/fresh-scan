# Deep-Scan Findings — FreshTrack MCP publish

The non-generic core of the series. These findings map Lovable's automated publish-time
scan (data exposure, paywall bypass, bulk access) onto FreshTrack's **real** surfaces.
Every finding cites the file it comes from so the screenshots are verifiable, not staged.

> Capture a screenshot of the scan summary and each finding detail. Redact real user data.
> File references point at the exact code the finding is about.

## Summary

| # | Category | Surface | Result | Action |
|---|----------|---------|--------|--------|
| 1 | Data exposure | Supabase RLS on user tables | ✅ Pass | Keep; cite policy in the brief |
| 2 | Paywall bypass | Client-side premium gating | ⚠️ Flag | Move enforcement server-side |
| 3 | Bulk access | No rate limits / spend caps | ⚠️ Flag | Public tool stays read-only + cheap |
| 4 | Claim integrity | Privacy-first marketing claim | ℹ️ Verify | Reconcile copy with backend reality |

---

## Finding 1 — Data exposure: PASS

**Surface:** `supabase/migrations/20251209092742_*.sql` and siblings.

Every user table enables row-level security and scopes reads to the owner:

```sql
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);
```

Because the MCP inherits the caller's auth context, an agent acting for a user can only
read that user's rows. No table is world-readable. **This is the finding to lead with** —
it shows the audience what "passed for the right reason" looks like.

**Screenshot:** scan data-exposure section = green; RLS policy open beside it.

---

## Finding 2 — Paywall bypass: FLAG (expected, teachable)

**Surface:** `src/hooks/usePremium.ts`.

The free-tier limit and premium gate are computed in the client:

```ts
const FREE_DAILY_AI_LIMIT = 3;
// ...
const isPremium = subscription?.is_premium ?? false;
```

This is correct for rendering the UI (show the paywall, disable a button). It is **not**
enforcement: once the backend is callable by an agent, nothing about "3 per day" or
"premium only" is guaranteed unless the *server* checks it.

**Fix path**
1. The public MCP tool exposes only non-gated, non-personal functionality.
2. Move the daily-usage counter and the `is_premium` decision behind a server-side check
   (Supabase RPC / edge function) so the limit holds regardless of caller.
3. Keep the client check too — for UX — but treat it as advisory.

**Screenshot:** paywall finding detail + the `FREE_DAILY_AI_LIMIT` line as the "before".

---

## Finding 3 — Bulk access: FLAG (design constraint, not a bug)

**Surface:** platform-level — no built-in rate limits or spend caps on public MCP tools
(per Lovable agent-integrations docs).

A single agent can call a public tool in a tight loop. For FreshTrack the public tool is a
read-only freshness lookup with no personal data, so the risk is **cost**, not disclosure —
but it's still real and worth naming on camera.

**Fix path:** keep the public tool stateless and cheap; anything expensive or user-specific
stays behind OAuth sign-in, where per-user limits apply.

**Screenshot:** bulk-access finding detail; note the "no rate limit" line in the docs.

---

## Finding 4 — Claim integrity: VERIFY

**Surface:** `src/components/PrivacyBadge.tsx` (`variant="full"`).

The UI claims *"All food data stays on your device by default."* FreshTrack also persists
food data in Supabase. That's not a contradiction if "by default" refers to a local-first
mode — but the moment the backend is agent-callable, the claim deserves a precise wording
pass so it stays honest under scrutiny.

**Fix path:** reconcile the copy with what the backend actually stores, and let the scan's
data-exposure pass (Finding 1) back up the privacy story rather than undercut it.

**Screenshot:** the PrivacyBadge full variant next to the RLS pass.

---

## How to present this in the content

- Brief & carousel lead with Finding 1 (pass) to establish credibility, then Finding 2
  (the flag) as the twist, then 3–4 as the "here's what maturity looks like" close.
- Never show a finding without its fix line. The whole differentiator is *operator who
  ships responsibly*, not *fear-seller*.
