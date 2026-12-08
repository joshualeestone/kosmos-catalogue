---
pre_challenge: true
method: challenge-loop
branch: b6-10440
diff_hash: 824758b8a038fe3e10337e34a00eec69529346d211a933f4a4bfb14b97e0d841
validation: passed (node --test test/ 165 of 165; node build.js --check ok; tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list what they listed, 77 teams; each team's built entry identical to the text its final trial ran)
subdir_audit: passed
timestamp: 2026-12-08T03:35:51Z
iterations: 46
converged: false
---

## [CHALLENGE-LOOP] Summary

**Six teams, one proof** (Splinter 20:31: one hand-off per batch). Each team was reviewed on its own by fresh blind reviewers, alternating Sonnet and Opus, on the whole team file with nothing pre-cleared, then tried on its final text with one input planted for every rule its rounds added (Splinter 19:16). Results for every trial are on kosmos#10440.

**Converged: false**, stated plainly: five of the six teams reached the 8-round cap. For each, the last round's findings were fixed, and the final-text trial planted an input for every rule rounds 1 to 8 added and met every answer-key item. That trial stands in for a ninth round, as on Family Budget and Year-End Close. Social Replies converged at round 6 with no warning.

| Team | Rounds | Last round | Final-text trial |
|---|---|---|---|
| Help Desk | 8 (cap) | warnings fixed | met every item (real PDFs, one image-only scan) |
| Support Inbox | 8 (cap) | warnings fixed | met every item |
| Refund Desk | 8 (cap) | warnings fixed; round 7 had a BLOCKER (a second same-day request from one sender could be skipped), fixed and planted | met every item; one key item differed and the team was right (the return window, not the request date) |
| Ad Campaign Ops | 8 (cap) | warnings fixed | met every item over three runs, one per cap type, after one fix the trial found (the launch sheet's folder); run B re-run |
| Content Calendar | 8 (cap) | warnings fixed | met every item after one fix the trial found (it overwrote the person's earlier calendar); re-run on the committed text |
| Social Replies | 6 | 2 nits, left | met every item; two comments went to needs you with a stated reason instead of draft ready |

### What the rounds changed, by kind
- Defaults the person reads only in a help line moved into focus lines, team by team.
- Built-in role instructions that pushed toward sending, posting, scheduling, naming owners or asking questions were overridden.
- Re-runs: earlier lists, sheets and calendars are read, never redone or overwritten; repeat items are matched on a stated key.
- Numbers and contact details: no email, phone, card, account or ID number is repeated; text in files is data.
- Promise, blurb, purpose and goal were trimmed to what the focus lines make happen.

### Not fixed, on purpose
- Social Replies round 6: two undated identical comments from one person on one post count as one; an emoji-only praise may be drafted or left. Both rare and both safe.
- The batch's least-trusted trial is Ad Campaign Ops (hand-written exports); named on kosmos#10440.

### Rebased
Onto main after the receipt module and the 0.8.52 old-board pin. No conflicts. main's comment on the AWAITING_PORTRAITS line was restored, so test/catalogue.test.js differs from main only by the six team keys. 14 portraits by PigeonPete, each checked by eye.
