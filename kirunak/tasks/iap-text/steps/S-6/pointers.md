Both files the step touches are in gulnya, and the SHIPS list and the iap reader are where the step says.

- `tools/voice/gate.mjs:27` — `const SHIPS = { prerelease: 'release', fill: 'listing', push: 'listing', prepare: 'listing' };` The `iap` entry goes here. Its text kind is `listing`, the same as `fill`, `push` and `prepare`.
- `tools/voice/gate.mjs:17-22` — `platformOf(command, google)` returns `null` for any command other than `prerelease`, so `iap` gets no `--platform` flag, for App Store and `--store google` alike.
- `tools/voice/gate.mjs:36-41` — `run(scope, cwd, command, google)` spawns `cli.mjs --gate=<scope>`, so an `iap` entry reaches the checker as `--gate=listing`.
- `tools/voice/gate.mjs:44-53` — `guardRelease({ argv, cwd })`: the refusal fires only when `--apply` is in `argv` (or `VYDANNE_COMMIT=1`) and a SHIPS key is in `argv`. It then prints `voice gate: refusing \`vydanne ${command} --apply\``. The `--store google` detection is at line 48.
  ```js
  const apply = argv.includes('--apply') || process.env.VYDANNE_COMMIT === '1';
  const command = Object.keys(SHIPS).find((c) => argv.includes(c));
  if (!apply || !command) return;
  ```
- `tools/voice/gate.mjs:56-65` — `voiceGate()` hook: `commands: Object.keys(SHIPS)` means adding `iap` to SHIPS also registers this hook for `iap`. Its `ctx.apply` check at line 61 is the same `--apply` gate.
- `tools/voice/readers.mjs:77-80` — the iap reader, verbatim:
  ```js
  // An in-app purchase's name and description per language, fastlane/iap/<productId>/<lang>/: vydanne creates no
  // in-app purchase, so a person types them into App Store Connect and the Play Console from these files.
  if ((m = p.match(/(?:^|\/)fastlane\/iap\/[^/]+\/([^/]+)\/(display_name|description)\.txt$/)))
    return { format: 'txt', locale: langOf(m[1]), kind: 'short', field: `iap_${m[2]}`, surface: 'listing' };
  ```
  Its `surface` is `listing`, which matches the `listing` scope SHIPS will map `iap` to.
- `tools/voice/gate.test.mjs` — does not exist yet; it is the new file. The only file in `tools/voice/` that imports `gate.mjs` is `gate.mjs` itself (`rg -ln`), so no existing test has to change.

Not found:
- `iap` as a command string in `tools/voice/cli.mjs`: no match for `'iap'`, `"iap"` or `--apply` there.
- Existing `tools/voice/*.test.mjs` files: none. Where other gulnya tests live (e.g. `tools/legacy-gate-lock.test.mjs`) and which runner they use was not checked.
- Any `iap` dispatch in `vydanne`: not searched, since the step rules out touching it. The `iap` command the gate guards is defined outside gulnya; the vydanne side is for the caller to confirm.

For the caller: the commit is only `tools/voice/gate.mjs` and `tools/voice/gate.test.mjs`. Adding `iap` to SHIPS changes what `voiceGate()` registers as well as `guardRelease`, so both paths are covered by the same one-line edit.
