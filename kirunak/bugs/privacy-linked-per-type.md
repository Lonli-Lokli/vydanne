---
id: vydanne/privacy-linked-per-type
title: App Privacy's linked answer per data type
written: 2026-12-03
quad-damage: no
importance: normal
importance-why: You fill in one app's Apple privacy form from a hand-written note, as the tool cannot print it.
---

## Who raised it
found by the agent: the review of Uharu's act results (uharu/first-release S-29z4r) found that `vydanne privacy` gives every data type one "linked" answer, taken from `tracking`, while Uharu's label needs one type linked and the others not. The owner ruled the line linked on 2026-12-03 (Uharu's notes.md, "The act results' review"), session 7e043ae4-882a-4094-ad43-c2b75c5371cc.

## Why
An app whose types differ in "linked" cannot print a true App Privacy record from vydanne today, so the owner types the form from a hand-written note instead of vydanne's print. A wrong print is worse than none: it reads as the answer.

## What was found
- `run()` builds each record's `data_protections` from one flag, `tracking ? "DATA_LINKED_TO_YOU" : "DATA_NOT_LINKED_TO_YOU"`, for every collected category [file /Users/volha/sources/vydanne/src/commands/privacy.mjs]
- Purposes can already be per category (`config.privacy.purposes` as a map), so a per-category shape has a precedent in the same config block [file /Users/volha/sources/vydanne/src/commands/privacy.mjs]
- Uharu needs Usage Data, Product Interaction (Analytics, not linked, no tracking) beside Diagnostics, Other Diagnostic Data (App Functionality, linked, no tracking), the second for the IP address Cloudflare's request logs keep up to 7 days [file /Users/volha/sources/game-juggle/kirunak/tasks/first-release/steps/S-29z4r/review.md]
- Apple counts personal data as linked, and an IP address kept past the request as collected [research https://developer.apple.com/app-store/app-privacy-details/]

## Questions
1. Should `privacy.linked` take a per-category map, as `purposes` does, with `tracking` still forcing every type linked?
   Proposed: yes. `linked: { OTHER_DIAGNOSTIC_DATA: true }`; a type is linked when tracking is on or the map says so; the default stays not linked, so no existing app's print changes.
2. Should the print list linked and not-linked types under separate headings, as App Store Connect's form asks them?
   Proposed: yes, one heading each, so the owner can type the form top to bottom.
3. The criteria and plan: a test per case (default, map, tracking overrides), the README's privacy section, one step and no heavy job.
   Proposed: yes, one build step on vydanne master; Uharu's `vydanne.config.mjs` then names its linked line in place of its hand-typed note.
