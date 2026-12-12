---
cron: "0 * * * *"
timezone: "Asia/Kolkata"
---

Close the loop with reporters whose bug has been fixed.

1. Call get_fixed_issue_reporters.
2. For each entry, call notify_reporter_of_fix:
   - in the reporter's language;
   - say what was fixed and the version to update to;
   - thank them (power users especially: their report made the fix possible).
   No promises, no personal data.
3. If there is nobody to notify, do nothing.
