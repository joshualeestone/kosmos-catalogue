---
pre_challenge: true
method: challenge-loop
branch: modslides-10435
diff_hash: a1edc71e51924296e36cbeebd13ae2c72949939892a518d6e90edd54c9477d59
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T06:01:22Z
iterations: 8
converged: false
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8, the cap. Every round was a fresh blind reviewer on the whole branch, alternating Opus and Sonnet, judging Slide Maker mainly as a product.
**Converged:** No. Round 8 found one blocker and four warnings. Each was fixed and re-tried by an isolated agent on a planted input; the fixes were not reviewed again, because the loop stops at 8 rounds.

**Validation:** after rebasing on origin/main, `node --test test/` 165 of 165; build problems none; `node tools/old-board.js`: 0.7.16, 0.8.51 and 0.8.52 list what they listed (77 teams, 154 roles).

**Trials:** nine isolated runs of Sylvia's rendered instructions, one before review and one after each round, several over two sessions in one project, all with a shell; each round's new rules had a planted input. Results on kosmos#10435.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [WARNING] Keynote does not open an .rtf outline and PowerPoint needs levels --> FIXED: tab-indented .txt slide outline
- [WARNING] Windows has no writer for the outline --> FIXED: plain text written directly
- [WARNING] no record across sessions; speaker notes outside the no-invention rule; private asides; length read two ways; form wishes refused; presenting untold; unreadable files; updating a deck; answering gaps --> FIXED: made.csv, as-written copies, versions
- [NIT] brand fonts, three files, figure meaning, reply language --> FIXED

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] the person's own corrections refused as content changes --> FIXED: only invention refused
- [WARNING] length "about" against "most"; private-line guessing; outline encoding; notes pop-up and print; versions of edited decks --> FIXED
- [NIT] date source, chart numbers in the outline, opening sentence, portrait age --> FIXED or accepted

#### Iteration 3
**Reviewer model:** opus
- [WARNING] notes fallback onto the projector; "outline" meaning two files; a revised paste; answers against a newer outline; "make the numbers look better" refused; pasted colleague text read two ways; unsourced figures flooding; pitch order adding slides; HEIC photos --> FIXED
- [NIT] fonts, print colour, made.csv quoting, version names, private lines quoted, session check, editing overclaimed --> FIXED

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] broken opening sentence; first sweep of a full folder; "first included"; a requested slide against the cap; three prices on one slide; web-address check; HTML charset; changed decks; private lines without line numbers; promise said "what you wrote"; unsourced line's place --> FIXED
- [NIT] made.csv columns, first slide, empty notes, finished-before-listing --> FIXED

#### Iteration 5
**Reviewer model:** opus
- [WARNING] a marked heading; worked-out figures; the more-than-three question only once; long inputs; the outlines folder trigger --> FIXED
- [NIT] notes before full screen, slide outline edits, file names, help wording --> FIXED

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] unmarked private lines not named in the reply; slide-by-slide order; overflow into notes; hardcoded decks/outlines; HTML escaping; no check the deck works; .docx not named --> FIXED
- [NIT] confidential label while waiting, pale brand colour, lang attribute --> FIXED

#### Iteration 7
**Reviewer model:** opus
- [WARNING] clicker keys and focus in the notes window; presenting steps; "changed again" read two ways; CONFIDENTIAL and "internal"; answers leading nowhere --> FIXED
- [NIT] PDF, slide numbers, Done section, gap language --> FIXED

#### Iteration 8
**Reviewer model:** sonnet
- [BLOCKER] a blocked notes window pointed to the slide outline, which has no notes --> FIXED: a #notes page in the same file, every slide's notes in order
- [WARNING] the HTML carries the notes, untold --> FIXED: the reply says to share the slide outline or a PDF printed without notes
- [WARNING] names with no plain letters --> FIXED: deck and today's date
- [WARNING] notes window on a local file --> FIXED: postMessage, following the current slide
- [WARNING] Notes:, Say:, Talk track: headings --> FIXED: into that slide's notes
- [NIT] Windows tools, right-to-left languages, unnamed dropped files --> DEFERRED: unreadable or unsupported cases are listed, never guessed
- Trial 9: a Japanese outline named 提案.txt became deck-2026-12-07.html; Say: and Talk track: went to the notes; postMessage used; the #notes page rendered every slide's notes; the reply said not to hand over the HTML file

#### Follow-up rounds on the round-8 fixes (Baron's hold, kosmos-catalogue#56)
**Reviewer models:** sonnet, opus, sonnet, opus, sonnet, opus, sonnet. Each round read only the latest fix commit, blind.
- [WARNING] fallback link untold, print rules, naming collisions, promise wording, web check loose --> FIXED, trial 10 and a browser check
- [WARNING] naming order, notes window against #notes page, message over the slide, promise read two ways, web exception --> FIXED, trial 11 and a browser check
- [WARNING] promise against worked-out figures, Notes to self read two ways, letter placement, message fading, links the person gave --> FIXED, trial 12 and a browser check
- [WARNING] web fonts and style sheets missed, letter against -2 and -outline --> FIXED, trial 13
- [WARNING] a bare src read as banning embedded pictures, the person's link window, SVG references --> FIXED: one rule, no web address in the file except the person's link, trial 14
- [WARNING] a picture as another file, a typed website --> FIXED: nothing reaches outside the file, trial 15
- [WARNING] the person's link not named as an exception, an address without its prefix --> FIXED, trial 16
- Last round: no blocker, no warning; four nits (plain prefix, a trailing full stop, escaping inside the link, noopener), none taken: trial 16 already escaped the ampersand and set noopener.
