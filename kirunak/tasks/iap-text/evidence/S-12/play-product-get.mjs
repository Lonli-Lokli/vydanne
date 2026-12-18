// S-12: one GET of KatyaFM's Play one-time product after the write, through the installed vydanne 1.7.0 PlayClient
// in dry-run, to record what the listings-only PATCH left alone (AC-4). Run from ~/sources/katyafm with
// `node --import <evidence/S-5/get-only.mjs> <this>`.
import { loadConfig } from "/Users/volha/sources/katyafm/node_modules/vydanne/src/config.mjs";
import { PlayClient } from "/Users/volha/sources/katyafm/node_modules/vydanne/src/play/client.mjs";
const cfg = await loadConfig("/Users/volha/sources/katyafm/vydanne.config.mjs");
const client = await PlayClient.create({ keyPath: cfg.google.serviceAccountKey, packageName: cfg.google.packageName, dryRun: true });
const res = await client.req("GET", `/oneTimeProducts/${encodeURIComponent(cfg.iaps[0].productId)}`);
const { listings = [], ...rest } = res.json;
console.log(`status ${res.status}`);
console.log(`listings: ${listings.length} languages: ${listings.map((l) => l.languageCode).sort().join(", ")}`);
console.log(JSON.stringify(rest, null, 2));
