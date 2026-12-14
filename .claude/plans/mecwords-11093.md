# mecwords-11093: Month-End Close says who posts (kosmos#11093)

## Why
Month-End Close's blurb ("you approve and post") and workflow promise ("ready for you to approve and post") say the person posts. The rest of the team says a named approver does: setup asks "Who approves and posts each journal entry? Give a role and work email" (help: "The team drafts and that person posts"), the purpose says "A named person posts every entry", and the journal agent drafts "for the approver to post". PigeonPete's marketplace page shows a gold "waits for you" box only where a line names the person's own sign-off, so the page showed one box while the blurb promised two. Found in design review (Mona Lisa) and traced to the catalogue by PigeonPete (12-14 11:17).

## Change
- blurb: "...variance notes for you, or whoever you name, to approve, post and sign"
- workflow.promise: "...ready for you, or whoever you name, to approve, post and sign."
- setup accounting-system help: "The team drafts entries for whoever you name to post. It never posts."
- Close Lead focus: "...and gives the person, or the approver they named at setup, one clear list of what to approve." (A focus line is also read by the agent, so it names people in the file's third-person style, not "you"; review round 4.)

"Whoever you name" covers every case the setup allows: the owner naming themselves, or naming a bookkeeper, and a separate reconciliation signer or variance reader (recon-signer and commentary-reader default to the entry approver). "Approve, post and sign" names all three outputs: entries are posted, reconciliations signed. Rejected: "for your approval" (still says the reader posts), "your approver" (wrong when the owner names themselves), "the person you name" (singular, though recon-signer may be a second person).

Effect on the marketplace page (kosmos#11093): the Close Lead line still names the person, so under PigeonPete's gold-box rule Month-End keeps its "waits for you" box; PigeonPete (12-14 11:21) also treats "whoever you name" / "the person you name" as gold and adds "or whoever you name" under the You lane when a box came from that wording.

## Weakest premise
That a reader meets "whoever you name" before setup has asked them to name anyone: the blurb shows on the card, and the accounting-system help is the 3rd setup question while entry-approver is the 10th. The blurb and promise lead with "you, or whoever you name" so an owner who keeps their own books sees it is them; the help reads as a forward reference answered in the same setup.

Left as they are (review round 3): the Close Lead's "the one summary the person reads" and the journal agent's "for the approver to post". "The person" is the catalogue's word for the human Kosmos works for (used across the teams files), and the summary is the owner's; "the approver" is true (entry-approver). Changing them is wording churn without a contradiction.

## Checks
node build.js --check; npm test (node --test test/).
