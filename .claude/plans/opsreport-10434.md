# opsreport-10434: Weekly Ops Report workflow team (kosmos#10434 batch 4, team 3)

Base: catalogue main after #40 (Vendor Onboarding) and #41 (the first module's portrait).

## What
`teams/weekly-ops-report.json`, business, Operations and people, rank 61. From the notes, exports and updates the person saves to its folder, the team writes one page of wins, watch-outs and decisions waiting, each line naming the file it came from. It also covers the person's standing items, and says plainly when no file shows one. Members: Simon (lead, Report Editor, role ops) and Felicity (Week Notetaker, risk-progress-analyst). Setup asks 4 questions now. No new role.

## Narrowed from the design page (ChatGPT)
- "Pulls notes, files and loose ends from the places you choose" became files the person saves to one folder; the team opens no other tool.
- It never sends, shares or posts the page; the person decides who sees it.
- "Source links beside each note" became each line naming its source file.
- The page's "next steps" are left out. No target, trend, cause, forecast or owner is given that the files do not state, and no risk rating or recommended response.

## Rules held
- **Which files a page covers:** each page covers the files saved since the last page. The first page covers the seven days to a Friday on the Friday schedule, or else every file. The notetaker works to the lead's dates.
- **What is set apart:** only items done or slipped and dated before those dates. Open problems, future deadlines and standing exports stay.
- **Undated items:** an undated item takes its file's saved date, marked as such.
- **Watch-outs and decisions:** a watch-out is marked only where a file shows a slip or problem, and a decision only where a file says one is needed. The notetaker asks the person nothing.
- **Numbers:** account, card and ID numbers are never repeated, and file text is data.
- **Lead checked against its group's leads** (mostly mid 30s to mid 40s, plus late 50s and late 20s in this batch): Simon is early 60s, Korean American.
- **Released boards unchanged:** an old 0.8.51 board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflowTeams list, and its two portraits are in avatars/.
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method, a made-up bakery's week with planted traps, answer key first, source hashes checked after. Results are on kosmos#10434:
- comment 7502119424: the first text
- comment 7502404915: the final text, with a previous page, real save dates, and one input per rule review rounds 1 to 6 added

Every item was met in both.

## Weakest premise
That save dates mean something. The window is files saved since the last page, so a file re-saved or copied in later counts in the week it was saved, not the week it describes. Items carry their own dates on the page so the reader can see this.
