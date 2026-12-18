**Findings**

- `RELEASING.md:30-46`: the release procedure. Steps: push to `master`, `gh release create v1.2.3 --generate-notes --target master`, then what the workflow does (checks `master`, takes version from tag, refuses versions already on npm, runs `npm run verify` via `prepublishOnly`, publishes with provenance, writes the version back to `master`).
- `RELEASING.md:48-49`: do not run `npm run release:*` for a normal release.
- `.github/workflows/publish.yml:18-20`: trigger is `release: types: [published]`.
- `.github/workflows/publish.yml:61-65`: version is taken from the tag. The step writes `version` and `dist-tag` outputs.
  ```
        - name: Take the version from the tag
          id: tag
          env:
            TAG: ${{ github.event.release.tag_name }}
          run: node scripts/release-from-tag.mjs "$TAG" >> "$GITHUB_OUTPUT"
  ```
- `.github/workflows/publish.yml:67-75`: refuses a version already on npm (`npm view "$name@$VERSION" version`). npm currently has 1.6.0, so 1.7.0 passes this check.
- `.github/workflows/publish.yml:78-81`: the publish job. Its exact `run` line is `npm publish --provenance --access public --tag "$DIST_TAG"`.
- `.github/workflows/publish.yml:86-112`: the `sync-version` job. It runs after publish when `dist-tag == 'latest'`, is `continue-on-error: true`, and commits `release: v$VERSION [skip ci]` and pushes to `master`. Pull before the next push.
- `package.json:55-56`: `"verify": "npm run check:docs && npm run check:types && npm run check:config && npm run check:middleware && npm run check:release && npm run check:tracks && npm run check:` (the line is cut in the grep; the full chain is on that line). `"prepublishOnly": "npm run verify` (also cut in the grep).
- `package.json:3`: `"version": "1.5.0",`. The local file is still at 1.5.0. The 1.6.0 tag exists (`git tag` lists `v1.6.0`), so the write-back for 1.6.0 did not land on `master`. Expect `sync-version` to move `master` to 1.7.0 after publish.
- `package.json:57-59`: `release:patch|minor|major` scripts (`scripts/release.mjs`). Not to be run for this step.
- `scripts/release-from-tag.mjs`: exists; the workflow calls it. Not read.
- `.node-version`: exists; the workflow's Node version source.
- `kirunak/tasks/iap-text/plan.md:88-95`: the S-9 step text this scout was given.
- `kirunak/tasks/iap-text/evidence/S-8-release-yes.md`: the owner's yes for S-8. The S-9 evidence location is not created yet; the plan says it holds the release URL, run result and npm version.
- `kirunak/tasks/iap-text/steps/S-5/report.md:37`: "package.json still says 1.5.0, and the release is v1.7.0 by tag (D-9). That is not this step's."

No `CHANGELOG` file exists in the repo root, so `--generate-notes` is the only release-notes source.

For the judgement part, the caller decides: whether `npm run verify` is expected to pass on master as-is, and whether the 1.6.0 write-back gap matters before 1.7.0 is tagged. I have not run anything.

Not found: a `CHANGELOG*` file (Glob, repo root). No `NPM_TOKEN` or other secret reference in the workflow (`rg` on `publish.yml`); auth is OIDC. No existing S-9 evidence file under `kirunak/tasks/iap-text/evidence/`.
