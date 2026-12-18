// S-5: the purchase half of `diff --store google` on KatyaFM's files and the live store. The command itself opens and
// deletes an edit for the listing half (a POST), which get-only.mjs refuses, so only `iapDiff` runs here, on the
// real PlayClient in dry-run. Run from ~/sources/katyafm with `node --import <get-only.mjs> <this>`.
import { loadConfig } from "/Users/volha/sources/vydanne/src/config.mjs";
import { PlayClient } from "/Users/volha/sources/vydanne/src/play/client.mjs";
import { iapDiff } from "/Users/volha/sources/vydanne/src/iap/diff.mjs";
const cfg = await loadConfig("/Users/volha/sources/katyafm/vydanne.config.mjs");
const client = await PlayClient.create({ keyPath: cfg.google.serviceAccountKey, packageName: cfg.google.packageName, dryRun: true });
console.log(`differences: ${await iapDiff("google", cfg, client)}`);
