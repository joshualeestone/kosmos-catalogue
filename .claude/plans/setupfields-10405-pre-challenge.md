---
pre_challenge: true
method: challenge-loop
branch: setupfields-10405
diff_hash: 6f8e27a722bb72cf3206c56b9b48eed8307ecdb8c85e9aa1a11202c3a93d0f2c
validation: passed
subdir_audit: passed
timestamp: 2026-12-07T21:39:46Z
iterations: 8
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8
**Converged:** Yes (iteration 8 raised NITs only)
**Total findings:** 15 actionable (0 BLOCKERs, 13 WARNINGs, 2 CONVENTIONs), plus NITs
**Fixed:** 14 | **Deferred:** 1 | **Asked (awaiting user):** 0

Most findings were about the secret-question word list, which April (format owner) set first; the change from
her list was sent to her. Kitty's three teams (#10406, branch apteams-10406) were run through the builder after
every change to the list and build clean each time.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 3 WARNINGs, 1 CONVENTION, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] build.js SECRET_ASK_RE: bare "key" and "secrets" refused ordinary questions (key suppliers, trade secrets) --> FIXED (b4f95e8)
- [WARNING] build.js SECRET_ASK_RE: PIN, SSN, credentials, login, pass phrase, card number missed --> FIXED (b4f95e8)
- [WARNING] build.js: default and choices were not checked for secrets --> FIXED (b4f95e8)
- [CONVENTION] plan: done-when names #10406, which this branch cannot show --> FIXED (18a3b77): measured and recorded
- [NIT] default case mismatch message; malformed asked double-counted; long lines

#### Iteration 2
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 2 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 2 of the above (bare login, PIN and secret were added in iteration 1)
- [WARNING] build.js: bare login, pin, secret refused "login method", "pin invoices", "secret-handling" --> FIXED (f481f68)
- [WARNING] build.js: security, verification, one-time codes and seed phrases missed --> FIXED (f481f68)
- [NIT] malformed asked counted toward the cap --> FIXED (f481f68)
- [NIT] long doc line --> FIXED (f481f68)

#### Iteration 3
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] README.md: still described 40 questions and none of the new fields --> FIXED (2621313)
- [WARNING] build.js: CVV, CVC, IBAN, sort code missed --> FIXED (2621313)
- [NIT] size test comment; ordinary default control --> FIXED (2621313)

#### Iteration 4
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 3 NITs
**Self-generated:** 1 of the above (README line from iteration 3)
- [WARNING] README.md: claimed "login" is refused, the code refuses a named login --> FIXED (02034ab)
- [NIT] README paragraph wrap --> FIXED (02034ab)

#### Iteration 5
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs, 1 CONVENTION, 3 NITs
**Self-generated:** 1 of the above (the (?!-) exemption from iteration 2)
- [WARNING] build.js: hyphenated and joined forms (API-key, apikey, client_secret, bank-login) passed --> FIXED (5d81280)
- [WARNING] build.js: "pin number" and "card pin" passed --> FIXED (5d81280)
- [CONVENTION] plan described the first word list --> FIXED (5d81280)
- [NIT] test title; README token note --> FIXED (5d81280)

#### Iteration 6
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 2 NITs
**Self-generated:** 0 of the above
**Duplicates of prior findings:** 1 (lower-case pin, decided in iteration 5)
- [WARNING] plan: #10406 teams build is not shown --> FIXED (18a3b77): the measurement against apteams-10406 is recorded
- [NIT] innocent account-number lines --> FIXED (18a3b77): named in README and plan

#### Iteration 7
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] build.js: access code, auth code, passkey, OTP, web login passed --> FIXED (d56307c)
- [NIT] promise not checked for secrets --> FIXED (d56307c)
- [NIT] "trade-secrets" and "secret santa" refused --> noted: the README says to reword such lines

#### Iteration 8
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 0 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [NIT] README says PIN without saying lower case passes (the plan says so)
- [NIT] "log in details" and "one time passcode" not listed
- [NIT] duplicate 61st-question assertion
**Converged** — no new actionable findings.

### Final Ledger

| # | Iter | Category | File:Line | Origin | Description | Status | Resolution |
|---|------|----------|-----------|--------|-------------|--------|------------|
| 1 | 1 | WARNING | build.js SECRET_ASK_RE | BRANCH | bare key, secrets refused ordinary words | FIXED | b4f95e8 |
| 2 | 1 | WARNING | build.js SECRET_ASK_RE | BRANCH | common secrets missed | FIXED | b4f95e8 |
| 3 | 1 | WARNING | build.js workflowProblems | BRANCH | default, choices unchecked | FIXED | b4f95e8 |
| 4 | 1 | CONVENTION | plan done-when | BRANCH | #10406 not shown | FIXED | 18a3b77 |
| 5 | 2 | WARNING | build.js SECRET_ASK_RE | SELF | bare login, pin, secret | FIXED | f481f68 |
| 6 | 2 | WARNING | build.js SECRET_ASK_RE | BRANCH | codes, seed phrases missed | FIXED | f481f68 |
| 7 | 3 | WARNING | README.md | BRANCH | old format described | FIXED | 2621313 |
| 8 | 3 | WARNING | build.js SECRET_ASK_RE | BRANCH | CVV, IBAN, sort code missed | FIXED | 2621313 |
| 9 | 4 | WARNING | README.md | SELF | login claim wider than code | FIXED | 02034ab |
| 10 | 5 | WARNING | build.js SECRET_ASK_RE | SELF | joined and hyphenated forms passed | FIXED | 5d81280 |
| 11 | 5 | WARNING | build.js SECRET_ASK_RE | BRANCH | pin number, card pin | FIXED | 5d81280 |
| 12 | 5 | CONVENTION | plan | BRANCH | first word list described | FIXED | 5d81280 |
| 13 | 6 | WARNING | plan | BRANCH | teams-build claim unshown | FIXED | 18a3b77 |
| 14 | 6 | WARNING | build.js | BRANCH | lower-case pin | DEFERRED | "pin" is an ordinary verb; named in the plan's weakest premise |
| 15 | 7 | WARNING | build.js SECRET_ASK_RE | BRANCH | access, auth codes, passkey, OTP, web login | FIXED | d56307c |

### NITs (non-blocking, across all iterations)
- The word list refuses some innocent lines (tokens, secret santa, account numbers); the README says to reword (iterations 5 to 7)
- "log in details" and "one time passcode" are not listed (iteration 8)
- A duplicate 61st-question assertion across two tests (iteration 8)

### Strengths (across all iterations)
- Every new rule has a control that could fail the other way: 60 and 61 questions, 8 and 9 asked now, twenty ordinary lines that must pass (all rounds)
- A malformed field is refused alone and kept out of the built entry through build(), not only workflowProblems (iterations 1, 7, 8)
- The README, doc comment, plan and code agree on the fields, defaults and limits, and name the word list's limits honestly (iterations 7, 8)
