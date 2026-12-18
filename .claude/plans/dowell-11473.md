# dowell-11473: a role may list its skills in "## What you do well"

kosmos#11473 (Josh 12-18 08:54): each ready-made role gets "a personality and skills that match the role", written
into what the agent does. The Finance sample (sent 09:14) gives each role a "What you do well" list of four to six
skills. Splinter, 09:14: the shape stands, a new section in the role format.

## Change
- lib/source.js: SECTIONS gains `What you do well` (field `well`) between Who you are and How you work. Optional.
  roleText writes it back in place. The order message names it.
- build.js: instructions writes `## What you do well` and its items between Who you are and How you work when the role
  has the field, nothing otherwise. compileRole refuses fewer than four or more than six items, and an empty or
  non-text item, like the other lists. The text checks (em dash, web address, markers, hidden characters) already
  read the built instructions, so the new items get them.
- README.md: the section described beside the other optional ones.
- test/role-format.test.js: parse, round-trip and placement; the four-to-six count both ways (three and seven
  refused, six allowed); out of order refused; em dash and web address refused; a non-list refused; controls.

## Not in this change
- No role text. The Finance roles land after Josh approves the sample, in their own change, then a category at a time.
- No Kosmos change: Kosmos reads the built instruction lines and never parses role sections.
- No packet importer change (tools/import-packet.js): a packet role carrying the section is refused there as an
  unknown heading. The Finance roles are written as role.md files, not imported; the importer learns the heading
  when a packet first needs it.

## Weakest premise
That an optional section is right rather than required. Required would refuse every role until all 154 are written,
so it becomes required only once every role has one (a later one-line change).
