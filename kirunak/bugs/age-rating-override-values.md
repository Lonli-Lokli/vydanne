---
id: vydanne/age-rating-override-values
title: age-rating refuses Apple's override values
written: 2026-11-30
quad-damage: yes
---

## Who raised it
found by the agent: in uharu/first-release S-27 (session 882a68b5-6e5e-461e-874d-d3d6fa6a3f43), setting Uharu's 9+
first as an override, `vydanne age-rating` refused `ageRatingOverrideV2: "NINE_PLUS"` as not a content descriptor.
Uharu went on with the honest descriptor instead (`violenceCartoonOrFantasy: "INFREQUENT_OR_MILD"`, read back as
NINE_PLUS), so nothing waits on this.

## Why
`resolveAttributes` checks every string key of its table against the content descriptors' values (NONE,
INFREQUENT_OR_MILD, FREQUENT_OR_INTENSE), the two overrides included, though its own comment says the overrides are
checked separately. So any override but NONE is refused before it reaches Apple. To see it: put
`ageRating: { ageRatingOverrideV2: "NINE_PLUS" }` in an app's vydanne.config.mjs and run `vydanne age-rating`; it
answers "ageRatingOverrideV2 must be one of NONE / INFREQUENT_OR_MILD / FREQUENT_OR_INTENSE".

## What was found
- `BASE` holds `ageRatingOverrideV2: N` and `koreaAgeRatingOverride: N` beside the descriptors, all strings [file src/commands/ageRating.mjs:29]
- The comment says "`kidsAgeBand` and the overrides are checked separately", but only `kidsAgeBand` is skipped [file src/commands/ageRating.mjs:33]
- The loop tests every string key against `DESCRIPTOR_VALUES`, so the overrides fall into it [file src/commands/ageRating.mjs:70]
- The refusal seen on Uharu's config, 2026-11-30 [command vydanne age-rating]
- Apple's spec gives ageRatingOverrideV2 NONE, NINE_PLUS, THIRTEEN_PLUS, SIXTEEN_PLUS, EIGHTEEN_PLUS, UNRATED, and koreaAgeRatingOverride NONE, ALL, TWELVE_PLUS, FIFTEEN_PLUS, NINETEEN_PLUS (ALL and TWELVE_PLUS beyond what was believed) [file https://developer.apple.com/sample-code/app-store-connect/app-store-connect-openapi-specification.zip openapi.oas.json 4.6.1, AgeRatingDeclarationUpdateRequest]
- Before the fix, 4 of the 5 tests in scripts/age-rating.test.mjs fail (NINE_PLUS refused as "must be one of NONE / INFREQUENT_OR_MILD / FREQUENT_OR_INTENSE"); a descriptor given NINE_PLUS is refused already [command node --test scripts/age-rating.test.mjs]
- After the fix, all 5 pass, and `npm run verify` passes with check:age-rating in it [command npm run verify]

## Fix written
- Overrides checked against their own values from Apple's spec, a test in verify, types and docs (README, SKILL.md) saying an override only raises the band [commit ffb7295]

## Questions
1. What should the fix be?
   Proposed: give each override its own set of values, taken from Apple's App Store Connect API schema for
   AgeRatingDeclaration (ageRatingOverrideV2 is believed to be NONE, NINE_PLUS, THIRTEEN_PLUS, SIXTEEN_PLUS,
   EIGHTEEN_PLUS, UNRATED, and koreaAgeRatingOverride NONE, FIFTEEN_PLUS, NINETEEN_PLUS; the fixer confirms both
   against Apple's published OpenAPI spec and cites it in the comment), check them in the loop before the descriptor
   branch, and make the comment true. Criteria: a check script (beside scripts/check-config.mjs, run by `npm run
   verify`) fails on today's code with NINE_PLUS refused, and passes after; a wrong override value is still refused,
   naming its own allowed values; a descriptor given an override value is still refused.
2. Should the docs say when to use an override rather than descriptors?
   Proposed: yes, one line in the age-rating docs: describe the content first, and use an override only to raise the
   rating Apple computes, since an override never lowers it.
