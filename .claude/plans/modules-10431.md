# modules-10431: marketplace modules (kosmos#10431)

**Done when:** a module is one agent with one written skill, read from modules/<key>/{module.json,skill.md}, checked by the
builder (the skill by every role rule), and published under a new top-level key `modules` and nowhere a released board
reads (roles and teams byte-identical to main); CSV Cleaner is the first, with its trial on the card.

Steps:
1. lib/source.js: read modules/<key>/ (exactly two regular files; parseRole takes a file label). DONE
2. build.js: compileRole shared by roles and module skills; module checks (fields, rank, labels across teams and modules,
   agent shape, name rules, portrait id module-<key>, workflow <= 3 questions all asked now, text guards); `modules` key;
   summary line; CSV acronym; no team caution on a module. DONE
3. modules/csv-cleaner. DONE
4. Tests: test/modules.test.js; names and portrait tests read module agents; copyRepo copies modules. DONE
5. README: A module section; old-board check lists `modules` as unread. DONE
6. Trial on the card. DONE (comment on kosmos#10431)
