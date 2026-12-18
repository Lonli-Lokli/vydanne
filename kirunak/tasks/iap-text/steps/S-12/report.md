# S-12 report: KatyaFM's purchase text written, and diff clean

**Done.** The owner's yes named both stores (evidence/S-11-write-yes.md, 2026-12-18, "Both"). From `~/sources/katyafm`
(11722dc2, installed vydanne 1.7.0), each command ran once, and each exited 0:

1. `npx vydanne iap --apply`: on the App Store, a new draft version (version 1 is APPROVED) and 19 languages, with
   name and description each. It printed the AC-3 line: "the text on sale stays version 1's until a person submits
   the new version in App Store Connect".
2. `npx vydanne iap --apply`, again: "nothing to change … nothing to write" (AC-2).
3. `npx vydanne iap --store google --apply`: on Google Play, 20 languages, `be` included. Live at once.
4. `npx vydanne iap --store google --apply`, again: nothing to write (AC-4).
5. `npx vydanne diff`: in sync with version 2 (PREPARE_FOR_SUBMISSION), so nothing was submitted (O-5).
6. `npx vydanne diff --store google`: in sync (AC-10). Plain `diff` compares only the App Store, so Play's purchase
   text needed this second run. It opens a Play edit and deletes it without committing.
7. A single read-only GET of the Play product, under S-5's get-only guard. It shows 21 listings (en-GB kept), the
   purchase option ACTIVE, and 174 regions AVAILABLE with prices.

Nothing was refused, retried or submitted.

**Gap for the reviewer (AC-4, prices).** No full snapshot of the product was taken before the write, so prices
cannot be compared before and after. The claim that they are unchanged rests on two things: the PATCH's
`updateMask=listings`, and the GET after the write.

**Files**

- `evidence/S-12-write.md`: the AC table, notes, and every run's output in full (colour codes stripped)
- `evidence/S-12/iap-asc-apply-1.txt`, `iap-asc-apply-2.txt`, `iap-google-apply-1.txt`, `iap-google-apply-2.txt`,
  `diff-asc.txt`, `diff-google.txt`: the raw output
- `evidence/S-12/play-product-get.mjs` and `play-product-get.txt`: the after-write GET and its output

**Left.** For a person: submit the App Store purchase's version 2 in App Store Connect when they choose. That is
outside this task (O-5).
