---
id: vydanne/play-data-safety
title: A Play data-safety command
written: 2026-12-02
importance: normal
importance-why: Google's data form is filled in by hand, so it can disagree with what we tell Apple.
---

## Who raised it
found by the agent: in uharu/first-release (session 7e043ae4-882a-4094-ad43-c2b75c5371cc, 2026-12-02), Uharu starts sending anonymous act results
(AC-37). Its store privacy answers must change on both stores. vydanne prints Apple's answers with `privacy`, but has
nothing for Play's Data safety form. That form is filled by hand in the Play Console.

## Why
Every game that sends anything (crash reports, the update check, act results) has to keep Play's Data safety form true.
Today vydanne has no command that prints or checks it from the same `privacy` block it uses for Apple, so the two
stores' answers can drift apart. It is a tool change used by every game, so it is a task of its own.

## What was found
- vydanne's registry says store-specific commands are not shared, naming "Play data-safety", and PLAY_COMMANDS has no such command. [file vydanne/src/registry.mjs:55]
- The README's `privacy` command prints the answers to paste into Apple's website, because Apple's privacy section has no API. [file vydanne/README.md:265]
- Uharu's A-5 changes the privacy promise: the act results are anonymous, and px's request logs keep the IP for up to 7 days. Its S-29z4o step re-checks both stores' answers. [file game-juggle/kirunak/tasks/first-release/amendments/A-5.md]

## Questions
1. Should vydanne gain `privacy --store google`, which prints Play's Data safety answers from the same `privacy` block as Apple's?
   Proposed: yes. One block in vydanne.config.mjs, two stores' answers, so they cannot disagree.
2. Should it also write the form through the Play Developer API, behind --apply?
   Proposed: only if the API has a data-safety write. The intake checks the androidpublisher v3 reference first. If it has one, it is a dry run without --apply, like every store-mutating command. If not, it prints, like Apple's.
3. Should preflight warn when the config's privacy block names a kind of data the app's code does not send, or the other way round?
   Proposed: no, out of scope. That needs a per-game scan, so it is its own draft if wanted.
4. Plan?
   Proposed: (1) map vydanne's privacy categories to Play's data types and purposes, with a test per category; (2) the print command; (3) the API write if it exists; (4) the README. Aspects: tooling only, with no app.
