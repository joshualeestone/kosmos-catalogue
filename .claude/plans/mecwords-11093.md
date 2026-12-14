# mecwords-11093: Month-End Close says who posts (kosmos#11093)

## Why
Month-End Close's blurb ("you approve and post") and workflow promise ("ready for you to approve and post") say the person posts. The rest of the team says a named approver does: setup asks "Who approves and posts each journal entry? Give a role and work email" (help: "The team drafts and that person posts"), the purpose says "A named person posts every entry", and the journal agent drafts "for the approver to post". PigeonPete's marketplace page shows a gold "waits for you" box only where a line names the person's own sign-off, so the page showed one box while the blurb promised two. Found in design review (Mona Lisa) and traced to the catalogue by PigeonPete (12-14 11:17).

## Change
- blurb: "...variance notes for the person you name to approve and post"
- setup accounting-system help: "The team drafts entries for the person you name to post. It never posts." (review round 1)
- workflow.promise: "...ready for the person you name to approve and post."

"The person you name" covers both cases the setup allows: the owner naming themselves, or naming a bookkeeper. Rejected: "for your approval" (still says the reader posts) and "your approver" (wrong when the owner names themselves).

## Weakest premise
That the reader of a blurb understands "the person you name" before they have seen the setup question. The setup asks it first thing, so the phrase is answered the moment they add the team.

## Checks
node build.js --check; npm test (node --test test/).
