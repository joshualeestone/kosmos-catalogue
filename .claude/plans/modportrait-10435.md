# modportrait-10435: the first module's portrait, and the team importer copies modules too (kosmos#10435)

## What

- avatars/module-csv-cleaner.webp: the portrait of the first module's agent (Matilda), made from the avatar block in
  modules/csv-cleaner/module.json by the method on kosmos#10407, 512 by 512 lossy WebP.
- test/catalogue.test.js: module-csv-cleaner comes off AWAITING_PORTRAITS, which is empty again.
- tools/import-packet.js: the throwaway copy the importer checks a packet in now takes modules/ as well.

## Why the importer changed in a portrait branch

Adding the portrait turned 8 import-packet tests red. The copy held avatars/ but not modules/, so the builder read the
module's portrait as nobody's ("no member or module agent has the id module-csv-cleaner") and refused every packet.
The portrait cannot merge without the fix, and the fix has no test without a module portrait, so they go together.

## Rejected

- Listing the portrait as an exception in the importer. The copy is meant to be the files a later build reads; the
  modules are among them.
- Waiting and adding the portrait with the second module. The first module is published with no portrait today.

## Weakest premise

That nothing else builds from a partial copy of the sources. The reviewer read lib/source.js and found the copy now
holds every file and folder a build reads; I did not search other tools for their own copies.
