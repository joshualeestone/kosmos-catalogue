# setupfields-10405: the catalogue builder half of kosmos#10405 (marketplace slice C)

## What this does
The setup questions in a workflow team (kosmos#10403's `workflow.setup`) gain three optional fields, settled with
April as the format's owner:
- `asked`: "now" (asked before Add, the default) or "later" (the team's lead asks it in conversation).
- `optional`: true or false (false when left out).
- `default`: one line; when the question has choices, one of them.

The builder also refuses:
- more than 8 "now" questions per team (MAX_ASKED_NOW), so the step before Add stays short;
- a question whose ask, help, default or any choice asks for a secret (asksSecret): a password, passcode, pass
  phrase, secret, token, credentials, a PIN, SSN, CVV, CVC or IBAN, a named key ("API key", "private key"), a named
  login ("bank login"), a security, verification or sort code, a seed or recovery phrase, or an account, routing,
  card or social security number. Words ordinary questions also use are matched only as a secret's name, so "key
  suppliers", "login method", "pin invoices", "trade secrets" and "keyboard" pass. Changed from April's first list
  in review (she was told).

MAX_SETUP goes from 40 to 60: the three contributed workflow teams run to 37 to 54 answers.

## Why
Measured first: the contributed teams' setup material is far more than a step before Add can ask. The board half
(kosmos branch guidedsetup-10405) asks the "now" questions on a step and hands the rest to the lead.

## Done when
The builder accepts the fields, refuses the bad shapes with a sentence each, and Kitty's three teams (#10406) build.
Measured against her branch apteams-10406 (its teams marked 8 asked now, the rest later): workflowProblems returns
no problem for any of the three. Her PR runs this builder on them for real once this is on main.

## Weakest premise
asksSecret is a word list. It refuses the words, not the intent, so a question could still ask for a secret in
other words ("What is your pin?" in lower case passes, on purpose, since "pin" is also an ordinary verb); and it
refuses some innocent lines ("Do you pay in tokens?", "How many account numbers do you reconcile?"), which the
author rewords. The board's brief also tells the lead never to ask for a secret.
