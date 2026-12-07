# pagesrace-10417: upload the Pages artifact in one job, deploy it in the next

Card: joshualeestone/kosmos#10417.

## Finished looks like
publish.yml uploads the github-pages artifact in a job (stage) that finishes before the job that
runs deploy-pages starts, so deploy-pages never lists the run's artifacts in the same second as the
upload. The tests fail if the upload and the deploy share a job again. Merged only after April's
publish of #19 has landed and Splinter has read the served file (Splinter, 12-07 16:48).

## Cause (measured, card #10417)
deploy-pages v4.0.5 (and v5.0.1, same code, no retry) calls ListArtifacts straight after the upload
in the same job. Finalize-to-list gaps of 0.4 to 1.2 s passed from 09-30 to 12-07 15:42; gaps of
0.4 and 0.7 s missed at 15:46 and 16:46 ("Found 2"). Artifacts from an earlier job were always listed.

## Steps
1. [x] New job `stage` (needs build, sign): tip check, download signed, checkout, check-deploy,
   upload-pages-artifact. contents: read only.
2. [x] `deploy` (needs stage): tip check, a wait (up to a minute) until the run's REST artifact list
   shows exactly one github-pages, configure-pages, deploy-pages. Same permissions plus actions: read.
   Added in review (raised by two blind rounds): the split alone rests on job start-up outlasting
   the lag. The REST list is not proven to be the list deploy-pages reads, so the wait narrows the
   premise rather than removing it.
3. [x] Tests: job list, hand-off check now in stage, tip check in stage, new test that the upload
   and deploy-pages sit in different jobs (control: fails on main's publish.yml).
4. [x] README: five jobs.
5. [ ] Challenge loop, PR, Baron.

## Weakest premise
That the REST artifact list and the list deploy-pages reads catch up together. If a split run
with the wait still misses, retry deploy-pages itself (continue-on-error, then a second attempt).
