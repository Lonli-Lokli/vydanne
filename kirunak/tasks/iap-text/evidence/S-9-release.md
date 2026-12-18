# S-9 vydanne 1.7.0 published

2026-12-18, under the owner's yes in evidence/S-8-release-yes.md.

## Before the release (this session)

- `git fetch`: origin/master had c5c12ea `release: v1.6.0 [skip ci]` (the 1.6.0 write-back), which local master
  lacked. As RELEASING.md says (pull before the next push), it was merged without a rebase: merge commit 8e1504c.
- `npm run verify` at 8e1504c: exit 0, 165 tests, 165 pass, 0 fail.
- `git push origin master` was refused. The only GitHub account on this Mac is dia-olka (gh and ssh), with pull-only
  access to Lonli-Lokli/vydanne. The owner was asked (steps/S-9/needs-1.json) and answered "C": the owner pushes
  and releases as Lonli-Lokli, and S-9 checks the result (notes.md, "S-9: who pushes").

## The release (by the owner, checked by this session)

- Owner, 2026-12-18: "I pushed and released myself".
- Release: https://github.com/Lonli-Lokli/vydanne/releases/tag/v1.7.0, tag v1.7.0, target master, published
  2026-12-18T14:56:25Z.
- Pushed master holds 8e1504c (`git merge-base --is-ancestor 8e1504c origin/master`: yes).
- publish.yml run 50320759851 (https://github.com/Lonli-Lokli/vydanne/actions/runs/50320759851), event `release`,
  head 8e1504c, status completed, conclusion **success**. Jobs: publish success, sync-version success.
- sync-version wrote back 2ceec0e `release: v1.7.0 [skip ci]` on origin/master, where package.json says 1.7.0.
  Local master was fast-forwarded to 2ceec0e.
- `npm view vydanne version`: **1.7.0**. dist-tags: latest 1.7.0 (next 1.0.0-rc.1, unchanged). Registry time for
  1.7.0: 2026-12-18T15:01:07.208Z.
