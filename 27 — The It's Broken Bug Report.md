# Problem 27: The "It's Broken" Bug Report

*Build an eve agent that turns "app not working" into a bug report an engineer can actually act on.*

**Area:** Software quality, customer support · **Good fit for:** channels, tools, subagents, hooks, human-in-the-loop

## The story

Divya Nair leads QA for a grocery delivery app in Kochi. Every morning she opens the bug queue and finds the same thing: reports from customers, support agents, store partners and even her own team that say little more than "not working". No steps, no device, no app version, no screenshot. Or a screenshot of the wrong screen.

Before any engineer can look at a bug, Divya or someone on her team has to go back to the reporter, ask the same five questions, wait a day, and try to reproduce it. Half the reporters never reply. Meanwhile, a real payment bug sat in the queue for two days last month as "payment issue pls check" before anyone realised forty users had been charged without an order.

## This morning's reports

These are reports that arrived overnight from different places. All users, stores and the app are fictional. You're free to use these as test data, change them, or write your own.

| **Source** | **The report** |
|---|---|
| Play Store review | "App not working. Worst app. 1 star." No reply channel except a public review response. |
| Support ticket | "Payment cut ho gaya but order nahi hua!!! ₹1,240 gaya. Refund kab milega?" No order ID, no UPI reference. |
| Internal QA Slack | "Checkout crashing on staging again." No build number. Two builds were deployed to staging yesterday. |
| Customer email | "The cart is showing wrong items, see screenshot." The screenshot is from a different grocery app. |
| Support chat, 14 similar messages | "Since the update I can't log in, OTP never comes." All 14 users are on the same mobile network in north Kerala. |
| GitHub issue by an intern | Title: "Fix the bug in cart". Body: empty. |
| Store partner WhatsApp | "Prices are wrong in your app, customers are fighting with my staff." The higher prices are late-night pricing, working as designed. |
| Detailed report from a power user | Clear steps, Android 13, app v4.8.2, screen recording attached. It matches an issue closed as "fixed" three weeks ago. |

## The problem

Most people who report bugs aren't testers. They don't know what information matters, and they report from wherever they happen to be: an app store, a support chat, a WhatsApp message to a store, a Slack channel. Reports arrive incomplete, duplicated, mislabelled, and sometimes aren't bugs at all.

The team spends its time chasing details instead of fixing things. Urgent problems hide among vague ones, and patterns, like fourteen OTP complaints from one region, go unnoticed because each report looks small on its own.

## Who it's for

- Customers and store partners who just want the problem fixed and won't fill a long form.
- Support agents who forward issues but don't know what engineers need.
- QA leads like Divya who triage the queue every day.
- Engineers who want a clean, reproducible report and nothing else.

## Realities to keep in mind

- Reporters are often frustrated. Asking them ten questions makes it worse.
- Some details can be found without asking, like app version from logs or device from the store review.
- Payment and login issues carry real money and trust. They can't wait in a queue.
- Not every complaint is a bug. Some are design decisions, some are other companies' problems.
- Duplicates and regressions look like new bugs unless someone checks.

## What success could look like

- Engineers receive reports with steps, device, version and evidence, or a clear note of what's missing.
- Reporters are asked only what's really needed, in their own language and tone.
- Money-related bugs reach the right people within minutes, not days.
- Duplicates and patterns are grouped instead of filed twenty times.
- Non-bugs get an honest, polite explanation instead of sitting in the queue.

Which of these your agent does, and how, is up to you.

## Building blocks you could explore

None of these are required. Use them, combine them, or ignore them.

- **Instructions:** how should the agent talk to an angry customer versus an engineer? What should it never promise?
- **Channels:** a GitHub channel that cleans up new issues, a webhook that receives support tickets, or a chat where reporters answer follow-up questions.
- **Tools:** looking up an order or payment by phone number, reading a screenshot, or searching for similar past issues.
- **Connections:** the issue tracker, the support desk, crash reporting, or app store reviews.
- **Skills:** what a good bug report looks like for this team, and how to tell a bug from a feature.
- **Subagents:** a "duplicate detective", a "severity judge", or a "reporter whisperer" that writes the follow-up questions.
- **Hooks:** stopping a report from reaching engineers until the essentials are there, or escalating anything that mentions money.
- **Human-in-the-loop:** Divya approving a "won't fix" or a public reply to a 1-star review.
- **Schedules and evals:** a morning summary of the queue, and test reports with known correct triage to check the agent against.

## Want to go further?

These are only ideas. Do your own if you have better ones.

- Spot regional or device-specific clusters and raise them as one incident.
- Reopen a "fixed" issue when a new report matches it, with the evidence attached.
- Close the loop: tell the original reporter when their bug is fixed.
- Write a reply to a public review that is honest and doesn't sound like a template.
- Turn a screen recording into numbered reproduction steps.

## Questions to think about

- The payment report has no order ID. How does the agent find the order without asking a frustrated customer five questions?
- Are the 14 OTP complaints one bug, fourteen bugs, or not your app's bug at all?
- What should happen to the store partner's "prices are wrong" report when it's working as designed?
- How should the agent handle a screenshot from a different app without insulting the customer?
- When is the power user's report a duplicate, and when is it a regression worth reopening?

## How submissions will be looked at

There's no single right answer. Reviewers will mostly look at:

- **Usefulness:** would a real buyer actually be helped?
- **Judgement:** does the agent handle messy, missing, and conflicting information sensibly?
- **Fit:** do the eve features you used make sense for this problem? More features doesn't mean a better score.
- **Creativity:** did you see something in the problem that others might miss?
- **Clarity:** can someone run your agent and understand your choices from the README?

## What to submit

- A **.zip of your agent project folder**. Leave out **node_modules**, **.eve**, **.output** and **.env.local**.
- A short **README** inside the zip: what your agent does, which eve features you used and why, how to run it, the names (never values) of the environment variables it needs, and one or two example conversations.
- Memory and sandbox setup are out of scope.

