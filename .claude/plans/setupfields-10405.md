# setupfields-10405: the catalogue builder half of kosmos#10405 (marketplace slice C)

## What this does
The setup questions in a workflow team (kosmos#10403's `workflow.setup`) gain three optional fields, settled with
April as the format's owner:
- `asked`: "now" (asked before Add, the default) or "later" (the team's lead asks it in conversation).
- `optional`: true or false (false when left out).
- `default`: one line; when the question has choices, one of them.

The builder also refuses:
- more than 8 "now" questions per team (MAX_ASKED_NOW), so the step before Add stays short;
- a question whose ask or help asks for a password, passcode, secret, key, token, account or routing number, or
  social security number (SECRET_ASK_RE, case-insensitive, whole words, so "keyboard" passes).

MAX_SETUP goes from 40 to 60: the three contributed workflow teams run to 37 to 54 answers.

## Why
Measured first: the contributed teams' setup material is far more than a step before Add can ask. The board half
(kosmos branch guidedsetup-10405) asks the "now" questions on a step and hands the rest to the lead.

## Done when
The builder accepts the fields, refuses the bad shapes with a sentence each, and Kitty's three teams (#10406) build.

## Weakest premise
SECRET_ASK_RE is a word list. It refuses the words, not the intent, so a question could still ask for a secret in
other words; the board's brief also tells the lead never to ask for one.
