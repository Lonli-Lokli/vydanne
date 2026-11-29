---
id: vydanne/prerelease-build-platform
title: prerelease takes another platform's build of the same number
written: 2026-11-29
quad-damage: yes
---

## Who raised it
found by the agent: in asilak/release-ios-1-6-play-1-7 S-20 (2026-11-29, session f0e5c561-b5f2-4e3c-8dc8-e501289384f4), `vydanne prerelease --apply` for the iOS ipa 4771 printed "build 4771: VALID" while App Store Connect held no iOS build 4771 yet; the build it printed was the Mac 4771, uploaded by altool during the iOS run.

## Why
An app with an iOS and a Mac build of one number (Asilak ships both from one commit) gets the wrong build: prerelease reports, assigns to the TestFlight group and points the App Store version at whichever platform's build is newest or held under that number. It is seen by uploading a Mac pkg of build N, then running prerelease for an iOS ipa of build N: it says the build is already up and never uploads, or it waits on the Mac one.

## What was found
- `appBuilds` lists the app's builds with no platform filter and keys them by number alone (`held.set(String(raw), b)`), so `alreadyUp` is true for an iOS ipa when only the Mac build of that number exists. [file src/commands/prerelease.mjs]
- `newestBuild` takes the newest build of the app on any platform (`sort=-uploadedDate&limit=1`, no `filter[preReleaseVersion.platform]`), and `waitForProcessing` returns the first one whose id differs from the one before the upload. [file src/commands/prerelease.mjs]
- In Asilak's run, Apple's upload records showed iOS 23e8643e COMPLETE at 16:50:15 PST and Mac 948dcc01 COMPLETE at 16:52:28, the iOS build listed only a few minutes later, and prerelease had already printed the Mac one as VALID. [research App Store Connect API buildUploads and builds by platform, read 2026-11-29]
- `prepare` was not misled: it attached the IOS build once processing ended. [command npx vydanne prepare --config vydanne.ios.config.mjs --apply]
- `node --test scripts/held-build.test.mjs`: the new "a Mac build of the same number is not the iOS build" failed on master ("refusing: build 7 is already on App Store Connect", the fake client holding only a MAC_OS build 7) and passes on bug/prerelease-build-platform, with a fake `xcrun` on PATH showing the ipa uploaded and the IOS build attached; "the build-number gate still counts every platform" (iOS 7 below a Mac 8 refused) passes on both; `npm run verify` passes on the branch. [command node --test scripts/held-build.test.mjs]
- Questions 1 and 2 read together: the gate refuses a number below any platform's highest or not above this platform's highest, so the same number on another platform passes (Q2's scenario needs it to). [file src/commands/prerelease.mjs]

## Fix written
- prerelease reads only IOS builds (`filter[preReleaseVersion.platform]=IOS` in `appBuilds` and `newestBuild`), keeps the number gate across platforms, test and docs updated [commit 700826e]

## Questions
1. Should prerelease filter every build lookup (`appBuilds`, `newestBuild`) by the upload's platform with `filter[preReleaseVersion.platform]=IOS`, and keep the build-number gate (the highest number) across all platforms?
   Proposed: yes; the gate is about the number Apple refuses to reuse per platform, but a number above every platform's is the safe rule, and the lookups that pick a build must see only that platform's.
2. Is the test a unit test with a fake client that returns a MAC_OS build of the same number and checks prerelease uploads and waits for the IOS one?
   Proposed: yes; no store call needed, and it fails on today's code.
