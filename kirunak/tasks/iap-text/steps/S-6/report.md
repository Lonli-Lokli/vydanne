# S-6: the voice gate stops `iap --apply` (AC-9)

Done. One commit in gulnya on master: `1f8cd45d8`, "tools/voice: the gate stops `iap --apply` over purchase text with a
voice error (vydanne/iap-text S-6)". Not pushed. Nothing committed in vydanne.

## Files (gulnya)

- `tools/voice/gate.mjs`: `iap: 'listing'` added to SHIPS, which covers both `guardRelease` and the `voiceGate()`
  middleware's commands; one header comment line says what `iap` checks. No `--platform` flag, so the App Store and
  `--store google` are checked alike.
- `tools/voice/gate.test.mjs` (new): a temporary repo with one purchase's `fastlane/iap` text, run through
  `guardRelease` in its own process, for both stores.

## Test

`node --test tools/voice/gate.test.mjs`, run directly (a light Node check, a few seconds; not queued).

- Before the change: 4 of 6 failed (the voice error was not refused, and clean text never reached the checker); the 2
  cases without `--apply` passed, as they should.
- After: 6 of 6 pass.

## Worth knowing

- The `listing` gate reads the app's whole listing, not only `fastlane/iap`, as it does for `fill`, `push` and
  `prepare`. So `iap --apply` is also refused for an error elsewhere in the listing.
- The `voiceGate()` middleware has no test of its own; the tests cover `guardRelease`, the path the games' configs use.
- `readers.mjs` lines 75-76 still say "vydanne creates no in-app purchase, so a person types them". After this task's
  release that is out of date. It was left alone: this step's commit holds only the two gate files.

## Left

Nothing for this step.
