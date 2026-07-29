# Friday Brief — I turned my food app into an MCP tool. Then I read the security scan.

*Build-in-public, beat by beat: enable → review → security-scan → publish.*

---

This week I did the thing everyone's talking about but few are showing: I took a live
Lovable app — FreshTrack, my AI food-tracking app — and exposed its backend as a hosted
MCP server, so it can be called straight from Claude or ChatGPT.

The interesting part wasn't turning it on. It was the automated security scan that runs
at publish, and what it told me about my own app before a single external agent touched it.

Here's the whole arc, unedited.

## 1. Enable

Lovable shipped agent integrations on July 15. Any publicly published Lovable app with a
backend can expose a hosted MCP server. One toggle. OAuth sign-in is the default, and you
can gate assistant access behind a paid plan.

*[Screenshot: agent-integrations panel, MCP enabled]*

Thirty seconds of work. Which is exactly the problem — 30 seconds is not enough time to
think about what you just exposed.

## 2. Review

So before publishing, I read what the MCP would actually expose. Two rules I set for any
public tool:

- **Read-only.** No tool that writes, deletes, or spends.
- **Cheap.** There are no built-in rate limits or spend caps, so every public tool has to
  be something I'm happy to serve a million times.

For FreshTrack that meant a "look up freshness for an item" style tool — and explicitly
*not* anything that reads a user's inventory, subscription, or profile.

*[Screenshot: exposed tools + scopes]*

## 3. Security-scan

At publish, Lovable runs an automated scan across three things that matter for a public
backend: **data exposure**, **paywall bypass**, and **bulk access**. This is where it got
useful. Full findings write-up is in the repo, but the headline three:

**Data exposure — passed, and here's why.** My tables use row-level security keyed to the
signed-in user (`auth.uid() = user_id`). The profiles, inventory, and subscription tables
are only ever visible to their owner. The scan confirmed no table was readable without
auth. Good — but I only knew it *passed* because I could point at the policy.

**Paywall bypass — flagged, correctly.** FreshTrack limits free users to 3 AI actions a
day and gates premium features. That limit lived in the client
(`FREE_DAILY_AI_LIMIT = 3`). Fine for a UI. Not fine the moment an agent can call the
backend directly — client-side limits are advisory, not enforcement. Fix: the free/premium
decision and the daily counter move server-side, and the public MCP tool never touches the
gated features at all.

**Bulk access — the one everyone forgets.** No rate limits means a single agent can call
your tool in a tight loop. For a read-only, non-personal freshness lookup that's a cost
problem, not a data problem — but it's real. Fix: keep the public tool stateless and cheap,
and put the expensive, personal stuff behind sign-in.

*[Screenshots: scan summary + each finding detail]*

## 4. Publish

There's no discovery directory — you distribute the MCP link yourself. So publish is really
two steps: ship the app, then hand someone the link and watch an assistant call it live.

*[Screenshot: published URL + MCP link working in Claude]*

## The takeaway

The security scan isn't a gate you pass. It's a mirror. It showed me that my app's paywall
was UI, not policy — a thing that was invisible until the backend became callable. That's
the whole build-in-public lesson this week: **exposing a backend to agents turns every
client-side assumption into a security question.**

Next week: I'll wire the paywall enforcement server-side and re-run the scan on camera.

---

*If you're publishing a Lovable app with an MCP server, the three-question checklist —
is it read-only, is it cheap, is the paywall real — will save you a bad week.*
