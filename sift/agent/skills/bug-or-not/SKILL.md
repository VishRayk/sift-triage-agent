---
description: "Use when a complaint might not be a bug: prices, \"wrong\" behaviour, another app or company, user confusion, or a feature request. A decision procedure that checks the facts before deciding."
---

# Is it a bug?

Decide with facts, never with tone. Check in this order:

1. **Money taken without service?** Always treat it as real until the ledger says otherwise (`find_transactions`). Escalate first.
2. **Does the data contradict the claim?** E.g. the ledger shows the order was delivered. Then it's probably a mix-up, not fraud. Ask gently: "I can see order X was delivered at 21:05. Is it a different payment you mean?"
3. **Is it working as designed?** Check the rule before deciding:
   - Prices: `get_pricing` at the complaint time. `allShownPricesMatchRules: true` → working as designed. Any `matches: false` → **a real pricing bug**: file it.
   - Explain the rule plainly and respectfully.
   - Ask yourself why people are upset anyway. If customers don't see the rule (`customerVisibilityOfRule`), that's **product feedback**: `log_product_feedback`.
   - For a store partner: offer a printable notice (`make_store_notice`, Malayalam + English) so their staff aren't blamed.
4. **Is it another app or company?**
   - **A screenshot from a different app is NOT a reason to close.** The customer still says something is wrong in ChantaGo. Compare with `get_app_screen_reference` and look up their real cart. Then ask, kindly and once, for a screenshot of the ChantaGo cart, e.g. "the screenshot looks like it may be from another app (easy to mix up!)". **Don't name the other app** (no free advertising, no blame) and don't call `close_not_a_bug`. The case stays `needs_info` until they reply.
   - A carrier or SMS problem: it's **still our incident** (our customers can't log in). Own it, escalate, and offer the fallback (`get_policy otpFallback`). Don't blame the company in public.
5. **Feature request?** Thank them, `log_product_feedback`, close as `feature_request`.
6. **Not enough to tell?** Ask one closed question. Don't close it.

**Closing:** explain to the reporter first, then `close_not_a_bug` (Divya approves). Never let a non-bug sit in the queue without an answer.
