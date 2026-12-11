# modlook-9738: each module carries its own tile look (kosmos#9738)

Problem: on staging 0.8.56 all 7 marketplace modules show the same plain square (Mona Lisa, #9738, 12-11).
Call: a required `look` ({ icon, colour }) on every module.json, the same names group-looks.json allows
(GROUP_ICONS, GROUP_COLOURS); build.js refuses a missing or malformed one, a look another module already has, and a
team heading's exact look, and publishes exactly the two names. README documents the field.
Rejected: one shared look (Josh 12-03: items should not look the same).
Picks (distinct, none a heading's exact pair; Mona Lisa may change): csv-cleaner gear/teal, document-translator
book/purple, invoice-chaser megaphone/red, invoice-reader folder/blue, meeting-notes calendar/indigo,
receipt-matcher coins/gold, slide-maker chart/orange.
Compatibility: boards read modules only with the marketplace switch on, and 0.8.56's moduleProblem refuses no unknown
field, so they load it and keep the plain square; the board half is kosmos branch modlook-9738.
Tests: test/modules.test.js (every module has one, no two share one, seven bad shapes refused, a shared look and a
heading's look refused, CONTROL clean). Mutant: removing the malformed-look refusal fails it.
Weakest premise: five picks share an icon (not a colour) with a team heading: gear (Operations and people), folder
(Money and paperwork), calendar (Plans and projects), coins (Money), megaphone (Marketing and sales). Whether that
reads as one group on the page is a design-shot question.
