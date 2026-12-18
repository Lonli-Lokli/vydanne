// S-3: the App Store writer's dry run on KatyaFM's real files and the live store. GETs only: the client is a
// dry run, and fetch itself refuses anything but a GET, so nothing can be written. Run from ~/sources/katyafm.
import { loadConfig } from "/Users/volha/sources/vydanne/src/config.mjs";
import { Client } from "/Users/volha/sources/vydanne/src/client.mjs";
import { runAscIap, liveAscIapText } from "/Users/volha/sources/vydanne/src/iap/asc.mjs";
const root = "/Users/volha/sources/katyafm";
const realFetch = globalThis.fetch;
const sent = [];
globalThis.fetch = (url, init = {}) => {
  const method = init.method || "GET";
  sent.push(method);
  if (method !== "GET") throw new Error(`refused: ${method} in a read-only run`);
  return realFetch(url, init);
};
const cfg = await loadConfig(`${root}/vydanne.config.mjs`);
const client = new Client({ keyId: cfg.keyId, issuerId: cfg.issuerId, keyPath: cfg.keyPath, keyContent: cfg.keyContent, dryRun: true });
const res = await runAscIap(cfg, client, { root });
console.log(`plans: ${res.plans.map((p) => `${p.productId} ${p.action} (${p.changes.length} languages)`).join("; ")}`);
console.log(`planned writes withheld: ${client.planned.length}`);
const live = await liveAscIapText(client, cfg, res.plans.map((p) => p.productId));
console.log(`live: ${JSON.stringify(live)}`);
console.log(`requests sent: ${sent.length}, all GET: ${sent.every((m) => m === "GET")}`);
