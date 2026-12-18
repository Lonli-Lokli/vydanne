import { runPlayIap } from "../../iap/play.mjs";
import { iapCommand } from "../../iap/command.mjs";

// `iap --store google` (kirunak vydanne/iap-text): every one-time product's title and description on Google
// Play. One-time products sit outside edits, so PlayClient's edit guard does not cover them: `runPlayIap` has
// its own dry-run guard and sends only GETs until --apply. An applied change is live at once, with no review.
export async function run(config, client, _language, opts = {}) {
  return iapCommand(runPlayIap, config, client, opts);
}
