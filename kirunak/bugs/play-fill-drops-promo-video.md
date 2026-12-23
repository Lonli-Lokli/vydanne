---
id: vydanne/play-fill-drops-promo-video
title: A plain Play fill removes the listing's promo video
written: 2026-12-23
quad-damage: yes
---

## Who raised it
found by an agent, before it sent an app's Play listing. No video was lost.

## Why
`vydanne fill --store google` puts each language's title, short and full description with a PUT, which replaces the
whole listing. The promo video has no local file, so it is not sent and Play drops it. To see it: a listing with a
video, a plain fill, then read the listing back. `--lang <code>` gives the video back and is safe.

## What was found
- The loop over every language sent only the local fields. [file src/play/commands/fill.mjs]
- The one-language path already merges the live fields under the local ones. [file src/play/oneLanguage.mjs]
- On the real API, in an edit that was then deleted: en-GB had a video before such a PUT and none after it. [command a probe script on the real API, kept privately]
- The new test fails without the fix (video undefined) and passes with it, 9 of 9 in the file. [command node --test scripts/play-lang.test.mjs]

## Fix written
- The every-language fill reads the live listings once and puts back the fields no local file holds. [commit 5afc6e0]

## Questions
1. Is the goal that no Play fill removes a listing field that has no local file?
   Proposed: yes. Criterion: a fill of every language leaves each language's video as Play holds it. Edge cases: a language Play does not hold yet gets no video; when the live listings cannot be read, the fill stops before it writes. Aspects: none, no app is touched. Plan: one step, the fix on bug/play-fill-drops-promo-video with its test, reviewed and merged.
