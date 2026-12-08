# modtext-10432: module agents get job titles (kosmos#10432, April's findings 7 and 8)

Done when: the served catalogue's seven module agents each carry a job title that is not the module's or its skill's name, every module skill's first line reads "You are **{{NAME}}**, a/an <that title>.", and the build refuses a module whose title repeats its name.

- build.js: instructions(r, identity); compileRole passes a module's agent title as identity; roles unchanged (identity undefined, label used as before).
- build.js: a module whose agent title equals its label or its skill's label is a build problem.
- modules/*/module.json: six titles (Payables Clerk, Expense Reconciler, Minute Taker, Translation Specialist, Presentation Designer, Receivables Clerk); checked against every team title, no collision.
- test/modules.test.js: pinned line updated; new test (identity line names the title, refusal with two arms, a clean control). Mutation check: reverting the identity pass turns 2 tests red.
- Portrait prompts carry "Role: works as a <title>", so the new titles also feed PigeonPete's single remake of all 59 (finding 1).
