---
pre_challenge: true
method: challenge-loop
branch: apteams-10406
diff_hash: 21bea67f778eb04f682b14614f40382e253c3474b151370e29b3a590e9f18ffa
validation: passed
subdir_audit: passed
timestamp: 2026-12-07T21:42:10Z
iterations: 7
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 7
**Converged:** Yes
**Total findings:** 28 actionable (0 BLOCKERs, 28 WARNINGs), all fixed; 1 accepted (portrait skip, agreed by April and Splinter, kosmos#10407)

Every round was a fresh blind reviewer on the whole branch, nothing pre-cleared.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** sonnet
- [WARNING] month-end-close variance-rule help stated a count (ten largest) --> FIXED (d0343e6)
- [WARNING] sales lead scored nothing though the purpose says it scores --> FIXED (d0343e6)
- [WARNING] sales research focus fixed a competitor count --> FIXED (d0343e6)
- [WARNING] accounts-payable goal promised "within a day" --> FIXED (d0343e6)
- [WARNING] sales disqualifiers and do-not-say, length, voice applied by no member --> FIXED (d0343e6)
- [WARNING] workflow tripwire filtered by the catalogue, could not fail on a deleted team --> FIXED (d0343e6), control went red
- [NIT] AWAITING_PORTRAITS skip --> ACCEPTED (kosmos#10407)

#### Iteration 2
**Reviewer model:** opus
- [WARNING] optional questions with no no-answer line (recon-signer, do-not-say, email-length, brand-voice) --> FIXED (97815fb)
- [WARNING] sales disqualifiers asked later though checked first --> FIXED (97815fb), asked before Add
- [WARNING] accounts-payable duplicate-check asked later with no interim rule --> FIXED (97815fb)
- [WARNING] weekly report to an unnamed controls reviewer --> FIXED (97815fb)
- [WARNING] currency and early-payment discount unused --> FIXED (97815fb)
- [WARNING] plan named the wrong base --> FIXED (97815fb)

#### Iteration 3
**Reviewer model:** sonnet
- [WARNING] non-po-approver, commentary-reader, buying-signals, currencies, payment-terms (last found by my own sweep) later with no until-answered line --> FIXED (d0f25bd)
- [WARNING] fiscal-year-end used by no member --> FIXED (d0f25bd), dropped
- [WARNING] approval-threshold implied small invoices skip approval --> FIXED (d0f25bd)

#### Iteration 4
**Reviewer model:** opus
- [WARNING] coding-rules, recon-difference, commentary-reader, offer, accounting-system used by no member --> FIXED (73db193)
- [WARNING] purpose said one accountant posts and signs, recon-signer allows two --> FIXED (73db193)
- [WARNING] sales lead behaviour with no suppression list unstated --> FIXED (73db193)
- [WARNING] focus lines over 200 characters, none elsewhere in the catalogue --> FIXED (73db193)

#### Iteration 5
**Reviewer model:** sonnet
- [WARNING] signal-window applied by no member --> FIXED (651781e)
- [WARNING] currency help promised a hold no member made --> FIXED (651781e)
- [WARNING] lead scoring line against score-weights help --> FIXED (651781e)

#### Iteration 6
**Reviewer model:** opus
- [WARNING] currency hold before the list is given contradicted its help --> FIXED (99d74da)
- [WARNING] contact-source implied signing in to a service, against "never signs in" --> FIXED (99d74da)

#### Iteration 7
**Reviewer model:** sonnet
No issues found. Ship: yes.

**Controls:** tripwire with one team dropped went red; an empty awaiting-portrait .webp went red; un-marking one question gave "asks 9 questions before Add".
**Tests:** catalogue 131/131, build --check ok (154 roles, 80 teams, 370 members).
**Trials:** kosmos#10406 comments 7495870916, 7495995863, 7496222757.
