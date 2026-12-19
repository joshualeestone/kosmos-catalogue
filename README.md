# Kosmos catalogue

The ready-made roles and prebuilt teams that [Kosmos](https://installkosmos.com) offers when you
create an agent or a team. One file per role and one per team, so every change to a job
description is a commit you can read.

Kosmos is moving to download the built catalogue only when someone opens the role picker or the
Team screen, so someone who only makes their own agents never downloads any of it
(joshualeestone/kosmos#4632). Until that ships, Kosmos carries a built-in copy.

## Layout

| Path | What it is |
|---|---|
| `roles/<key>/role.md` | One role: its job description and working rules |
| `teams/<key>.json` | One team: a lead and 1 to 5 people who report to the lead (2 to 6 people) |
| `modules/<key>/module.json`, `modules/<key>/skill.md` | One module: one agent with one written skill (see A module) |
| `groups.json` | The groups the role picker shows, in order, and the roles in each |
| `team-groups.json` | The headings the team picker shows, in order, for `business` and for `personal` (kosmos#5021) |
| `group-looks.json` | Each team heading's icon and colour on the marketplace, each a name from the builder's fixed lists (kosmos#10403) |
| `settings.json` | Text every team shares |
| `kosmos-builtin-roles.json` | The roles and groups Kosmos has built in: a team member may use a menu role, a catalogue role may not reuse any key. Kept by hand; Kosmos's tests will compare it with its own roles through `kosmosRoles` |
| `build.js`, `lib/` | The builder and its source reader |
| `sign.js`, `check-deploy.js`, `published-serial.js` | Signing, the deploy gate and the published-serial check (see Publishing) |
| `published` | An empty marker, committed after the first publish (see Publishing) |
| `names-us.json`, `lib/names.js` | The names a member may have, and the rules they keep (see A team). A copy of Kosmos's `tools/names-us.json`; `test/names.test.js` checks every member |
| `avatars/<team>-<slot>.webp` | Team members' portraits (fictional, generated people) |

### A role

```markdown
---
name: Chief of Staff
summary: Runs your week, keeps your priorities straight, and leads your assistant team
first: Tell me your top three priorities this month and I will plan your week around them.
caution: It drafts and plans; it never sends or accepts anything outside Kosmos on its own.
---

What the role does, in one or two sentences.

## Who you are

Its character, in three to six sentences.

## How you work

- Exactly three working rules.
- One of them says what it will not do (or the `## What you never do on your own` list says it).
- Each on one line.
```

A role may also follow the teams packet brief (kosmos-teams-packet-format.md): an `archetype:` line
in the front matter (a short lowercase phrase, the role's default temperament) may stand in for
`## Who you are`, which it then renders as "You are a <archetype>.", and two optional lists may
follow `## How you work`, in this order: `## What you ask the person before doing` and
`## What you never do on your own` (one to four items each). A role without them builds exactly as
before.

A role may also list its skills in `## What you do well`, between `## Who you are` and
`## How you work` (kosmos#11473): four to six items, each one line, saying what this agent is good
at and the checks it always runs before it hands work over. A role without it builds exactly as
before.

`caution` is optional. Give one only to a role whose main job acts outward for the person (sends,
posts, books, pays) or advises on money, tax, health, law or hiring, and state the same limit in
one of its rules or its never list. Every paragraph and rule stays on one line; the builder refuses a wrapped one.

A new role also needs its key added to a group in `groups.json`.

### A team

A team file names each member's role key, the title of their seat, a suggested first name
(unique across the whole catalogue), what they focus on in this team, and a portrait
description. `rank` orders teams within `business` or `personal`. `group` is the team's heading in the
team picker, exactly one of its kind's names in `team-groups.json`; the build refuses any other value, and it is
the only check (Kosmos heads a team with a bad group by its kind rather than refusing the catalogue). A new
heading goes in `team-groups.json` first, and every heading there needs at least one team.

A new heading also needs a line in `group-looks.json`: an `icon` and a `colour`, each one of the names
`GROUP_ICONS` and `GROUP_COLOURS` in `build.js` list. The board draws its own art and colours for those names,
so the catalogue never carries a picture, a colour value or an address.

Every team is on the one marketplace, sorted by its group. A team may also carry a `workflow` block
(kosmos#10403): its tile then shows "Workflow included", and `"featured": true` also puts it in the row at the
top.

```json
"workflow": {
  "promise": "One line: what the team gets done for you.",
  "setup": [
    { "key": "ledger", "ask": "Which accounting system do you use?", "help": "Optional line.", "choices": ["QuickBooks Online", "Xero", "Other"], "default": "Xero" },
    { "key": "approvers", "ask": "Who approves bills over your limit?", "asked": "later", "optional": true }
  ],
  "featured": true
}
```

A team with a workflow may also carry `flowOrder` (kosmos#11093): its members' slots, each exactly once, in the order
the work runs, for the swim lane on the team's marketplace page. The build refuses any other list, and refuses one on a
team with no workflow. The builder does not require it, but `test/catalogue.test.js` expects one on every workflow
team, so a new workflow team adds its order too. Without one, Kosmos falls back to its own order.

A team with a workflow also carries `personSteps` (kosmos#11093): where the person signs off, for the gold "You ..."
boxes in that swim lane. Each entry is `{ "from": <member slot>, "does": <verb>, "what": <1 to 60 characters, said to
the reader, one line with no space at either end and never two in a row>, "named": <true when setup lets the person
hand it to someone they name> }`, following `flowOrder` (an entry's `from` never comes before the one before it);
`does` is one of approve, post, send, sign, decide, pay, file, publish or book. The build guards the shape Kosmos
draws, so it refuses any other entry, a repeated entry, an empty list, a list on a team with no `flowOrder`, and the
field on a team with no workflow; order is checked against a well-formed `flowOrder`. `test/catalogue.test.js` expects
it on every workflow team except policy-answers, which answers the person's own questions and has no sign-off. Take
each step from the team's own blurb, promise and setup questions; when it is present it is the only source of the gold
boxes for that team.

A team with a workflow is published under its own top-level key, `workflowTeams`, never in `teams`. Kosmos boards
before the marketplace list `teams` as their Create a Team menu and ignore any other top-level key, so they never
show a workflow team; a marketplace board reads both, and shows workflow teams only while the person's
marketplace switch (`kosmos marketplace on`) is on. `test/catalogue.test.js` holds a workflow team out of `teams`.

### A module

A module (kosmos#10431) is the small version of a team: **one new agent carrying one written skill**, added to a project
the person picks as an ordinary member (never its lead). A person with no project gets one, from the module's
`project` line. It works on what it is given and reports back; it has no schedule of its own, and anything that
would leave the computer is a draft for the person, as with the teams. Modules come with Kosmos+ (kosmos#10414).

Each module is a folder holding exactly two files:

- `modules/<key>/skill.md`: the skill, in the role.md format above and checked by the same rules (three working rules,
  an archetype or a Who you are paragraph, the optional What you do well, ask and never lists), except that it takes no `caution:` line.
  Its `name` is the skill's name, and it is never a role: the role picker does not list it.
- `modules/<key>/module.json`:

```json
{
  "key": "csv-cleaner", "rank": 1, "label": "CSV Cleaner", "blurb": "One line for the tile",
  "purpose": "One line: what it does for the person.",
  "project": { "name": "Clean exports", "goal": "What the project is for, when Kosmos makes one" },
  "agent": { "name": "Matilda", "title": "Data Tidier", "focus": ["one line", "another"],
             "avatar": { "apparentAge": "...", "presentation": "...", "heritage": "...", "hair": "...", "attire": "...", "expression": "..." } },
  "workflow": { "promise": "One line.", "setup": [ { "key": "date-format", "ask": "Which date format?", "choices": ["...", "..."] } ] },
  "look": { "icon": "gear", "colour": "teal" }
}
```

`workflow` is the team workflow block (see A team) with two limits: 1 to 3 setup questions, and every one asked
before Add (`asked` left out or `now`), since a module has no lead to ask later, and no `featured`. The agent's name keeps the same name
rules as a team member's, across the whole catalogue, and its portrait is `avatars/module-<key>.webp`.

`look` is required: the module's tile icon and colour on the marketplace (kosmos#9738), one name each from the same
fixed lists as `group-looks.json`. No two modules may share a look, and none may use a team heading's exact look.
A board that lists modules but predates kosmos#9738 ignores it and draws the plain square.

Modules are published under their own top-level key, `modules`, never in `roles` or `teams`. Released boards read
`roles`, `teams` and `groups` and never `modules`, so their role picker and Create a Team list exactly what they listed before, and the old-board check
needs no declaration for a module.

### What released boards show (the old-board check)

The checks above read the catalogue themselves. `test/old-board.test.js` asks released copies of Kosmos instead:
each engine pinned in `old-boards.json` is downloaded from the published release, refused unless its sha256 is the
pinned one, and given this build. It is red only on what a released board would show differently in kind:

1. the engine refuses the built file at all (the message carries the engine's own reason);
2. a key appears in, or disappears from, what it lists (the teams of "Create a Team", the roles, the role headings),
   or moves to another heading (a team also when it moves between business and personal);
3. it lists a team it could not make, such as one with a member whose role that release does not have. This one
   cannot be declared: fix the team.

Rewording a role, adding a portrait, changing a team's members, reordering: green, and there is nothing to run.

`old-board/shown-<version>.json` is what each engine lists for main: each key with its kind and heading, sorted. A pull request
that MEANS to change what released boards list declares it by changing those files:

```
node tools/old-board.js            # what differs, in words
node tools/old-board.js --write    # declare it: rewrites old-board/, then commit it with the change
```

A change to `old-board/` is rare, so read it in review: each added line is something every released board gains,
each removed line something it loses. Adding an ordinary team or role is one added line in each file. A workflow
team is in neither, unless it brings a new role: roles are one list that released boards do read.

What this check cannot see: a part of the catalogue that no pinned engine reads (today `workflowTeams`, `modules`,
`groupLooks`, `teamGroups` and `avatarStyle`), and content (it is not looked at, on purpose).

**When production moves past the newest pin**, the boards most people run are no longer asked. The check notices
that itself: `node tools/old-board.js --pins` (a step of every pull request's test run) reads the served
production pointer and compares its version with the newest pin.

- Production is newer: a warning for 3 days, then red. The 3 days count from the release's own build time (its
  manifest's `built.at`), the only date a release carries; the host does not say when it was promoted.
- The pointer cannot be read: a warning that says the pins were not checked. Never a pass, never red.
- Production is newer but its build time cannot be read (or is in the future): it stays a warning, says why, and
  never turns red by itself.
- Whenever production is newer, it prints the one command that fixes it, run ON MAIN in a pull request of its own:

```
node tools/old-board.js --add-pin   # pins what production serves now and writes its shown file; commit both
```

`--add-pin` refuses unless production is newer than the newest pin and the check is green for the engines already
pinned, so run it on main. It downloads that release, checks it against the pointer's sha256, measures its tree
hash, asks it what it lists, then writes `old-board/shown-<version>.json` for that release only and appends the pin
to `old-boards.json`. Read the new file in review: it is what the release lists today. It is run on main because the
check can only
vouch for the engines already pinned: a change that only the new release would list is not seen. Once the pin is
on main, other pull requests bring main in; a re-run alone reads the same old files.

The pins do not grow with every release. A pin added this way is marked `rolling`, and `--add-pin` keeps the two
newest of those (production, and the newest one added before it) and removes older ones with their shown files. A pin
with no `rolling` mark is never removed by it, so never give that mark to 0.7.16 or 0.8.51.

If `--add-pin` fails because the new release cannot be asked, the check needs a change, not a pin. So that the red
does not hold every pull request meanwhile (the repair included), record the release in `old-boards.json`:

```
"notAsked": [{ "version": "0.9.0", "why": "its engine has no team listing module the runner can call" }]
```

That makes the watch a warning for that version only; the warning says boards on it are not covered and still
names `--add-pin`, which takes the entry out when the release is pinned. An entry must name a release newer than
every pin, so one for a release that production has left behind cannot linger; `--add-pin` drops those too.

Never remove 0.8.51, the last release from before the marketplace. The watch is not part of `publish.yml`: a
stale pin must never hold back a publish.

The engines are kept under `~/.cache/kosmos-catalogue-old-boards` and re-hashed against the pinned tree hash on
every use, so nothing in that folder can pass as an engine. The first run needs the network (one download of
about 60 MB for each pinned engine). The check fails, never skips, when an engine cannot be fetched or run: a red
that says "answered 5xx"
or names a timeout is the release host, not your change, and a re-run is the answer.

A promise and 1 to 60 setup questions are required, each question with a key (lowercase words and hyphens,
once per team), an ask, an optional help line and optional choices (2 to 12 different lines). Three more are
optional (kosmos#10405): `asked` is "now" (asked on a step before Add, the default) or "later" (the team's lead
asks it in conversation), and at most 8 per team are asked now; `optional` is true or false (false when left
out); `default` is one line, and one of the choices when there are choices. No promise, ask, help, default or
choice may ask for a secret (a password, PIN, API key, token, bank or portal login, or account number): those go through
Connections in Kosmos. The check is a list of words, not of meanings (`asksSecret` in `build.js`), so it also refuses some innocent
lines ("Do you pay in tokens?", "How many account numbers do you reconcile?"): reword those. Every line is
at most 200 characters, and no other field is taken. A team file may hold only the fields `TEAM_FIELDS` in
`build.js` lists, so a new team field is added there first; a misspelt one is refused rather than dropped. The
text gets every check the rest of the team gets, because the board refuses the whole catalogue over a marker or
comment anywhere in a team.

Suggested names come from the most popular U.S. first names (kosmos#9794): the top 500 female or
male names by total births, 2015 to 2024, from the Social Security Administration's national data.
`names-us.json` here is a copy of the list Kosmos keeps, with its source and years, in
`tools/names-us.json` in joshualeestone/kosmos; when that list changes, copy it here. A woman's
portrait takes a name from the female list, a man's from the male list, and anyone else a name on
both. Names on its `skip` list, spelled any way, are never used: titles, brands, religious and
virtue words, a singer's name, and the names of Kosmos's own agents. In one team no two names share a first letter or first sound (Camila
and Khalil), end the same way (Ethan and Ryan, Riley and Ellie), or have the same consonants
(Omar and Amir). Across the whole catalogue no two names are spellings of one name (Grayson and Greyson,
Aiden and Aidan, Mackenzie and Mckenzie), so teams made on one computer never hold two of one
name. The check is coarse on purpose: it also keeps some near names apart (Mia and Maya), which
only narrows the choice. A short form or another language's form of a name (Kate and Katherine,
Alejandro and Alexander) is a different name and may appear in another team, as two coworkers'
names do in any office. `node --test test/` checks all of
this.

## Building and checking

Needs Node 26 or later (the publish workflow's signing job rebuilds on the runner's own node, 20 or
later, and compares) and a git clone (the build's serial is the commit time). Nothing to install.

```sh
node build.js --check   # check everything, write nothing
node --test test/       # the catalogue's rules
node build.js           # write dist/catalogue.json and (while PUBLISH_PORTRAITS is on) copy the portraits into dist/
```

**`PUBLISH_PORTRAITS` in build.js is on (kosmos#6257).** Turned off, the portraits in `avatars/` are still
checked, but the catalogue names none and none is copied.

The builder refuses to write anything while a single problem remains: a duplicate key or first
name, a team without exactly one lead and 1 to 5 reports, a role whose rules are not three, an
em dash in any spelling, a team member on a role that exists neither here nor in Kosmos, and more
(see `build.js`).

## House rules for text

- Plain, everyday English. No em dashes. The builder accepts printable ASCII, accented Latin
  letters, curly quotes, the en dash and the pound, euro and degree signs, and nothing else (see
  `HIDDEN_RE` in `build.js`).
- No web addresses, links, HTML or commands in role or team text: the builder refuses them.
- Every person is fictional. Personality comes from the job, never from age, gender or heritage.
- Nothing here names a real person, a real customer, or anyone's computer or account: this
  repository is public.

## Publishing

Every push to `main` runs `.github/workflows/publish.yml`: the tests, the build, then
`node sign.js`, which signs `dist/catalogue.json` with the key in the `CATALOGUE_SIGNING_KEY`
secret and writes `catalogue.json.sig`. The result is deployed to GitHub Pages.
installkosmos.com/catalogue/ will pass through to it (a rewrite in the installkosmos.com site, part
of joshualeestone/kosmos#4632).

What the signed file carries, and what Kosmos will check once its download ships (#4632):
- **The signature** covers the file's exact bytes, verified against the public key Kosmos carries
  (the same key as `signing-key.pub.pem` here), so a file changed anywhere between this repo and
  the person's computer is refused.
- **`serial`**, the commit time of the build and, in `publish.yml`, always above the serial already
  published (the workflow fetches it and `published-serial.js` checks it; a local `node build.js`
  uses the commit time alone), so
  Kosmos can refuse a catalogue older than the one it holds. An old file replayed later still has a
  valid signature; the serial is what stops it. A copy of Kosmos that holds no catalogue yet has
  nothing to compare against, so Kosmos will also refuse any serial older than the one it was
  released with.
- **`avatar.imageSha256`** for every portrait, so an image fetched beside the catalogue can be
  checked too.

The file and its signature are two downloads, and each cache between here and Kosmos can hold
either one a little longer than the other just after a publish. A mismatch then looks like a bad
signature, so Kosmos will retry once before refusing, and a refusal will leave it on the catalogue
it already had.

**Who can change what Kosmos trusts:** anyone who can merge to `main`, because `main` is what gets
signed. The key is a secret of the `catalogue-signing` environment, which only `main` may use, so
a workflow on another branch cannot read it.

**The key shares a job with as little code as possible.** `publish.yml` builds in one job, signs in
a second, checks and uploads the signed files in a third, deploys them in a fourth and confirms in
a fifth (the upload and the deploy are separate jobs because the deploy's lookup can miss an
artifact uploaded a moment earlier in its own job, kosmos#10417); only the signing job can read the
key, and it runs just three actions (checkout, download-artifact and upload-artifact), each pinned
to a commit, plus the builder and `sign.js`, on the runner's own node (20 or later; the build was
measured byte-identical on 22 and 26, and a mismatch fails closed). It builds the catalogue again
from its own checkout and signs only if that matches what the build job made, byte for byte, so
nothing that runs in the build job chooses the content that is signed. The one value it takes from
the build job is the serial, which the builder bounds below by the commit time and above by an hour
past the clock.
Every job that can publish re-checks that it is running for the tip of `main`, and the job that
uploads to Pages re-verifies the signature and uploads exactly the catalogue, its signature and the
portraits it names.
Dependabot proposes updates to the pins as pull requests; the tests list the sign job's three
commits, so an update to one of them fails until someone edits that list after reading the change.

**After the first publish, commit an empty file named `published`** at the top of the repo. From
then on a missing catalogue on Pages stops the publish, instead of being read as "nothing published
yet", which would drop the serial floor. Every publish after the first stops until it is committed.

**To undo a change, merge a revert.** Never move `main` back: the publish would re-ship old
content under a new, higher serial, silently, with nothing in the history to say why. A ruleset on
`main` refuses force-pushes and deletion for that reason.

`sign.js` refuses to publish when the secret does not match `signing-key.pub.pem`. Changing the
key needs a new pair, a new `signing-key.pub.pem`, and a Kosmos release carrying the new public key.
