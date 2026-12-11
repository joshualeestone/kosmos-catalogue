# modlook-9738: each module carries its own tile look (kosmos#9738)

Problem: on staging 0.8.56 all 7 marketplace modules show the same plain square (Mona Lisa, #9738, 12-11).
Call: a required `look` ({ icon, colour }) on every module.json, the same names group-looks.json allows
(GROUP_ICONS, GROUP_COLOURS); build.js refuses a missing or malformed one and publishes exactly the two names.
Rejected: one shared look (Josh 12-03: items should not look the same).
Picks (distinct; Mona Lisa may change): csv-cleaner gear/teal, document-translator book/purple, invoice-chaser
megaphone/red, invoice-reader folder/blue, meeting-notes calendar/indigo, receipt-matcher coins/green, slide-maker
chart/orange.
Compatibility: boards read modules only with the marketplace switch on, and 0.8.56's moduleProblem refuses no unknown
field, so they load it and keep the plain square; the board half is kosmos branch modlook-9738.
Tests: test/modules.test.js (every module has one, no two share one, seven bad shapes refused, CONTROL clean).
Mutant: removing the refusal line fails it (6 pass, 1 fail).
Weakest premise: a module sharing an icon with a team heading (coins, megaphone, chart) may read as one group.
