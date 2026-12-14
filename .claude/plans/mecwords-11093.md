# mecwords-11093: Month-End Close says who posts (kosmos#11093)

## Why
Month-End Close's blurb ("you approve and post") and workflow promise ("ready for you to approve and post") say the person posts. The rest of the team says a named approver does: setup asks "Who approves and posts each journal entry? Give a role and work email" (help: "The team drafts and that person posts"), the purpose says "A named person posts every entry", and the journal agent drafts "for the approver to post". PigeonPete's marketplace page shows a gold "waits for you" box only where a line names the person's own sign-off, so the page showed one box while the blurb promised two. Found in design review (Mona Lisa) and traced to the catalogue by PigeonPete (12-14 11:17).

## Change
- blurb: "...variance notes for whoever you name to approve, post and sign"
- workflow.promise: "...ready for whoever you name to approve, post and sign."
- setup accounting-system help: "The team drafts entries for whoever you name to post. It never posts."
- Close Lead focus: "...and gives whoever you name one clear list of what to approve."

"Whoever you name" covers every case the setup allows: the owner naming themselves, or naming a bookkeeper, and a separate reconciliation signer or variance reader (recon-signer and commentary-reader default to the entry approver). "Approve, post and sign" names all three outputs: entries are posted, reconciliations signed. Rejected: "for your approval" (still says the reader posts), "your approver" (wrong when the owner names themselves), "the person you name" (singular, though recon-signer may be a second person).

Effect on the marketplace page (kosmos#11093): the Close Lead line no longer says "the person", so under PigeonPete's gold-box rule (a line must name a sign-off and the person) Month-End may show no "waits for you" box. That is accurate when the owner names someone else; PigeonPete is told so he can decide how the page treats "whoever you name".

## Weakest premise
That the reader of a blurb understands "the person you name" before they have seen the setup question. The setup asks it first thing, so the phrase is answered the moment they add the team.

## Checks
node build.js --check; npm test (node --test test/).
