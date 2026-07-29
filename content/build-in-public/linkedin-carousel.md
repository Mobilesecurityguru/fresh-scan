# LinkedIn Carousel — "I exposed my app to AI agents. The security scan taught me more than the launch."

8 slides. Operator voice. One idea per slide. Pair each with the matching screenshot from
the [capture checklist](./README.md#screenshot-capture-checklist).

Suggested post caption (goes in the LinkedIn body, not on a slide):

> I turned a live app into an MCP tool that Claude and ChatGPT can call. Took 30 seconds.
> Then the security scan showed me my paywall was a UI, not a rule. Here's the whole arc —
> enable → review → security-scan → publish — including the findings most people never show. 👇

---

## Slide 1 — Hook
**I made my app callable by AI agents in 30 seconds.**
The scary part wasn't how easy it was.
It was what the security scan found next.
*[Screenshot: MCP enabled toggle]*

## Slide 2 — The setup
Lovable shipped agent integrations (Jul 15).
Any published app with a backend → a hosted MCP server.
Callable from Claude & ChatGPT. OAuth by default.
*One toggle. That's the trap.*
*[Screenshot: agent-integrations panel]*

## Slide 3 — Beat 1: Enable
Two rules before I flip the switch on anything public:
→ **Read-only.** No writes, no deletes, no spend.
→ **Cheap.** No built-in rate limits, so assume a million calls.
*[Screenshot: exposed tools + scopes]*

## Slide 4 — Beat 2: Review
Before publish, I read what the MCP *actually* exposes.
Not "what I meant to build" — what's reachable.
My rule: nothing personal. No inventory. No subscription. No profile.
*[Screenshot: tool scope list]*

## Slide 5 — Beat 3: The scan (data exposure)
The scan checks 3 things. First: **data exposure.**
✅ Passed — every table is row-level-secured to its owner
(`auth.uid() = user_id`).
Lesson: you only get to say "passed" if you can point at the policy.
*[Screenshot: scan summary]*

## Slide 6 — Beat 3: The scan (paywall bypass)
Second: **paywall bypass.** ⚠️ Flagged — correctly.
My "3 free AI actions/day" limit lived in the client.
Fine for a button. Useless once an agent calls the backend directly.
**Client-side limits are advisory, not enforcement.**
*[Screenshot: paywall finding detail]*

## Slide 7 — Beat 3: The scan (bulk access)
Third: **bulk access.** The one everyone forgets.
No rate limits = one agent can loop your tool forever.
Fix: keep the public tool stateless + cheap.
Put anything expensive or personal behind sign-in.
*[Screenshot: bulk-access finding detail]*

## Slide 8 — Beat 4: Publish + CTA
No discovery directory — you hand out the link yourself.
The scan isn't a gate. It's a mirror:
**exposing a backend to agents turns every client-side assumption into a security question.**
→ Publishing a Lovable MCP? Ask: read-only? cheap? is the paywall *real*?
*Follow for the server-side fix + re-scan next week.*
*[Screenshot: MCP link working in Claude]*
