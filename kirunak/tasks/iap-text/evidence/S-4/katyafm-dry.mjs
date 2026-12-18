// S-4: the Google Play writer's dry run on KatyaFM's real files and the live store. Read-only: the client is a dry
// run, and fetch itself refuses anything but a GET to androidpublisher (the one POST let through is the OAuth token
// exchange, to the service account's own token_uri). Run from ~/sources/katyafm. Prints no key or token.
import { loadConfig } from "/Users/volha/sources/vydanne/src/config.mjs";
import { PlayClient } from "/Users/volha/sources/vydanne/src/play/client.mjs";
import { runPlayIap, livePlayIapText } from "/Users/volha/sources/vydanne/src/iap/play.mjs";
const root = "/Users/volha/sources/katyafm";
const realFetch = globalThis.fetch;
const sent = [];
globalThis.fetch = (url, init = {}) => {
  const method = init.method || "GET";
  const host = new URL(url).host;
  const token = method === "POST" && host === "oauth2.googleapis.com";
  if (!token) sent.push(method);
  if (method !== "GET" && !token) throw new Error(`refused: ${method} ${host} in a read-only run`);
  return realFetch(url, init);
};
const cfg = await loadConfig(`${root}/vydanne.config.mjs`);
const client = await PlayClient.create({ keyPath: cfg.google.serviceAccountKey, packageName: cfg.google.packageName, dryRun: true });
const res = await runPlayIap(cfg, client, { root });
console.log(`plans: ${res.plans.map((p) => `${p.productId}: ${p.changes.length} languages to write, ${p.untouched.length} left alone`).join("; ")}`);
console.log(`planned writes withheld: ${(client.planned || []).length}`);
const live = await livePlayIapText(client, cfg, res.plans.map((p) => p.productId));
console.log(`live: ${JSON.stringify(live)}`);
console.log(`store requests sent: ${sent.length}, all GET: ${sent.every((m) => m === "GET")}`);
