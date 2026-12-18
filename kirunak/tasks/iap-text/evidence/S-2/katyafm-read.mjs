import { loadConfig } from "/Users/volha/sources/vydanne/src/config.mjs";
import { readIapText } from "/Users/volha/sources/vydanne/src/iap/local.mjs";
const root = "/Users/volha/sources/katyafm";
const config = await loadConfig(`${root}/vydanne.config.mjs`);
const show = (label, cfg) => {
  const r = readIapText(cfg, { root });
  console.log(`## ${label}`);
  console.log("problems:", r.problems.length ? r.problems : "none");
  for (const s of ["asc", "google"]) {
    for (const [pid, langs] of Object.entries(r[s].products)) {
      console.log(`${s} ${pid}: ${Object.keys(langs).length} languages: ${Object.entries(langs).map(([c, t]) => `${c}<-${t.from}`).join(" ")}`);
    }
    for (const n of r[s].notes) console.log(`${s} note: ${n}`);
  }
};
show("KatyaFM as its config stands", config);
show("with localeMap en -> en-GB, en-US on both stores (D-5)", { ...config, localeMap: { en: ["en-GB", "en-US"] }, google: { ...config.google, localeMap: { en: ["en-GB", "en-US"] } } });
