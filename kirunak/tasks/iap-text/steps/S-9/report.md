# S-9 report: vydanne 1.7.0 published

What I did:
- First run: merged origin's v1.6.0 write-back (c5c12ea) into master without a rebase (8e1504c), and
  `npm run verify` passed (165/165). The push was refused because dia-olka, the only GitHub account here, has
  pull-only access, so I asked the owner (needs-1.json).
- The owner chose C and pushed and released v1.7.0 as Lonli-Lokli (notes.md). This run checked everything with
  read-only calls. Release v1.7.0 was published at 14:56:25Z, targeting master. publish.yml run 50320759851 finished
  with success, and so did both of its jobs (publish, sync-version). origin/master has 2ceec0e `release: v1.7.0`, and
  `npm view vydanne version` is 1.7.0 (latest).

Files: evidence/S-9-release.md (the release URL, the run's result and the npm version), this report.

What is left: nothing for S-9. Local master is at 2ceec0e, level with origin. The kirunak records in the working tree
(progress.md, review.md, research/, steps/S-9/, the evidence) are still uncommitted, waiting for the evidence and
records commits.
