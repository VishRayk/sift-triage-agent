---
description: "Use when calling generate_incident_kit for an incident. What to write for each audience (support agents, public status note, engineers, release manager, the other company) and what never to include."
---

# Incident Kit: one document per audience

You write the language parts. The tool generates the data parts (finance sheet, vendor evidence, postmortem timeline) from records.

| Part | Audience | Write |
|---|---|---|
| `supportReplyEn` / `supportReplyHinglish` / `supportReplyMalayalam` | Support agents pasting replies | 2–4 sentences: what's happening, what customers should do now (e.g. the WhatsApp OTP fallback), what happens next (quote policy). The same facts in all three. Malayalam in Malayalam script. |
| `statusNoteDraft` | Public status page | 1–3 sentences: who is affected (no names, no internal IDs), a workaround if any, "we'll update this page". |
| `engineerBrief` | Owning engineers | Symptom, scope (numbers), when it started, what changed (deploys, webhook errors), evidence IDs, hypotheses with confidence, what's ruled out (e.g. "not the 4.9.0 update: versions are mixed"). |
| `releaseGoNoGo` | Release manager (when a build is involved) | "rc.4: NO-GO (checkout crash). rc.3: clean." |
| `vendorRequest` | The other company (carrier / SMS vendor) | What we observe, when it started, what we ask them to check. Factual, no blame. |

**Never include:** unmasked personal data, promises, or blame. The tool checks the replies and the status note and refuses them if they break the rules.
