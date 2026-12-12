---
description: "Use before filing a bug with file_bug_report. What \"engineer-ready\" means for ChantaGo's team, the required details per category, and how to write steps from fragments."
---

# What an engineer-ready report looks like

An engineer should be able to reproduce the bug **without contacting anyone**. If that isn't possible yet, the report says **exactly what's missing and why it matters**. Silence is never acceptable.

## Required details (the Definition of Ready)

Every detail must be either in `fields` (with its `source`: reporter / lookup / inferred, and a confidence) or listed in `missing`. The gate refuses anything else.

**Universal:** `actual`, `expected`, `platform`, `os_version`, `app_version`, `environment` (prod/staging), `when`, `scope` (how many reports and people), `evidence`, `steps`.

| Category | Also required |
|---|---|
| payment | `transaction` (payment ID), `ledger_state` (captured / no order), `amount` |
| login_otp | `carrier`, `region`, `otp_channel` (SMS/WhatsApp), `time_window`, `delivery_status` |
| crash | `build`, `crash_group`, `screen` |
| cart | `account`, `cart_snapshot`, `items` |
| pricing | `store`, `item`, `timestamp`, `shown_vs_expected`, `pricing_rule` |
| catalog | `account`, `items`, `store` |
| other | (universal only) |

## Writing it

- **Title:** symptom + where + who, e.g. "Checkout crashes when applying a coupon on staging build 4.9.1-rc.4".
- **Steps:** numbered and concrete. Rebuild them from fragments only if you're confident; otherwise steps = what is known, plus `missing: steps`.
- **Fields:** one entry per fact, with its source. `via` names the tool that found it. Example: `{ field: "app_version", value: "4.9.0", source: "lookup", via: "get_device_context", confidence: 1 }`.
- **Inferred** facts: confidence below 1, and the reasoning in the summary. Example: "build inferred as rc.4 because the crash group exists only on rc.4 (confidence 0.9)".
- **Evidence:** crash group IDs, payment IDs, review IDs, attachment names. Never raw personal data.
- Link the incident or related issue in `links`.

## Good vs bad

- ❌ "Checkout crashing on staging again."
- ✅ "NPE in CheckoutViewModel.applyCoupon on staging build 4.9.1-rc.4 (crash group CRASH-CHK-0412, 23 events since 17:12, absent on rc.3). Steps: open checkout → apply coupon → crash. 'Again': similar to #298 (fixed in 4.8.0-rc.3), different stack frame."
