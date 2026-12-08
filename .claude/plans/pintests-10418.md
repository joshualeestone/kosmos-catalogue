# pintests-10418: the tests the pin watch's last review round deferred (kosmos#10418)

Round 7 of pinwatch-10418 (kosmos-catalogue#33) judged the branch mergeable and listed test gaps on its newest
lines. They were deferred there so the reviewed head was the merged one. This branch answers them. No behaviour
changes: tests, three comments, and one sentence in old-boards.json's about.

## What is tested now

- A removed pin's shown file that cannot be deleted: said in the output, never thrown as "no pin added".
- old-boards.json is written before the removed pins' shown files are deleted.
- Versions compare as numbers in --add-pin and in the notAsked validation.

## Rejected

- A test of the 30-second pointer timeout. A host that never answers would hold the test for the timeout times
  three tries. The timeout would have to become a parameter first, which is a behaviour change this branch does
  not make.
- Making a file undeletable on disk for the first test. --add-pin's own check must read that file as green just
  before, and a folder that cannot be written would also stop the new shown file. The test stands in for
  fs.rmSync for the one call and restores it in finally.

## Weakest premise

That standing in for fs.rmSync tests the same thing a real undeletable file does. A reviewer on #33 measured the
real case by hand (a file flagged immutable): the pin was added and the line read "could NOT remove".
