---
pre_challenge: true
method: challenge-loop
branch: heic-10435
diff_hash: 5d4c56f9c2cdea177075bda5aea3e6cb98bf2df77e9fcaa781062af207817c9e
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T07:51:03Z
iterations: 3
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 3
**Converged:** Yes. Round 3 (sonnet, on the scan fix and the comma) found nothing above NIT.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** sonnet (on 5b271dfeb0, the HEIC rule)
- [WARNING] which file is recorded as read and cited: the copy or the original --> FIXED (d8e67f586e): the original is recorded and cited, the copy is only a working file
- [NIT] never-lists do not allow the copies folder --> FIXED (d8e67f586e)
- [NIT] copy names could collide --> FIXED (d8e67f586e): the original's size is added
- [NIT] nothing forbids installing a converter on Windows --> FIXED (d8e67f586e): you install nothing
- [NIT] placement in an unrelated bullet --> DECLINED: How you work must have exactly three bullets (build check)

#### Iteration 2
**Reviewer model:** opus (whole branch)
- [CONVENTION] a missing comma in both never-lists --> FIXED (7a42446a41)
- [NIT] seven wording NITs (copy name with date, shape test on copies, failed conversion recorded or not, two meanings of copy, split folders, Windows Photos app, rebuilt record) --> DECLINED: each needs a coincidence or ends in a question to the person

#### Iteration 3
**Reviewer model:** sonnet (on 63206ea283 and 7a42446a41)
- [NIT] "no marks in it" overlaps the read-from-a-picture line --> DECLINED: the newer, specific sentence governs
- [NIT] output format for a scanned PDF and mixed PDFs --> DECLINED: translate everything the original says still lists any page left out
- [NIT] unclear versus could-read-two-ways --> DECLINED: both are listed

### Trials (made-up files, doubt in the picture)
- Receipt Matcher: 8 checks, 7 passed before the fix; the HEIC photo failed and passes after it.
- Invoice Reader: 4 of 4 passed; a HEIC invoice passes after the fix, original unchanged by fingerprint.
- Document Translator: text PDF passed; the scan failed before the fix and passes after it.

### Validation
- npm test: 165 pass, 0 fail.
- build problems: [].
- tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list what they listed (77 teams, 154 roles).
