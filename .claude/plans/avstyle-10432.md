# avstyle-10432: avatarStyle describes the look the catalogue has (kosmos#10432 finding 1, Splinter 08:31)

Done when: settings.json's avatarStyle, from which every portrait prompt is built (build.js, teams and modules), describes the served look (tight head-and-shoulders headshot, warm muted colour, a softly blurred workplace) instead of a plain warm-neutral background; the build and tests pass; no portrait image changes.

Splinter's ruling 08:31: the office look stays (356 of 459 portraits have had it since 09-30, on teams boards can already add), so the defect is the spec text. Checked against three original portraits (accounting and two others, 09-30): all tight headshots, warm muted, blurred office (window, shelves, warm lamps). The Kosmos app does not read avatarStyle (git grep on main), so only the catalogue's prompts change.
