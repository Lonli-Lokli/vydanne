import sharp from "sharp";
import { green } from "../util.mjs";
import { runAscIap } from "../iap/asc.mjs";
import { iapCommand } from "../iap/command.mjs";

// In-app purchase text on the App Store (kirunak vydanne/iap-text): every product's name and description, in
// every language with files under fastlane/iap/<productId>/<lang>/ (or the config's `iaps`), checked against
// Apple's limits before any call, then written. A dry run until --apply, like every store command: it lists
// each product, language and field, live text beside new, and sends only reads. `--store google` is
// src/play/commands/iap.mjs. `push` runs `iapStep`.
//
// VYDANNE_FLATTEN=<png> still flattens a screenshot to RGB (sim captures are RGBA, and ASC rejects them for the
// Review Screenshot); it touches no store, so bin builds no client for it (registry `localWith`).
export async function run(config, client, _credentials, opts = {}) {
  if (process.env.VYDANNE_FLATTEN) return flatten(process.env.VYDANNE_FLATTEN);
  return iapStep(config, client, opts);
}

/** `iap` as a step of `push`: the same writer on the same client, never the flatten branch. */
export function iapStep(config, client, opts = {}) {
  return iapCommand(runAscIap, config, client, opts, { note: IMAGES });
}

const IMAGES = "Images are not written by `iap`: the Review Screenshot (tall, required, RGB; VYDANNE_FLATTEN=<png> makes one) and the Promotional Image (1024x1024, optional, from zdymak).";

async function flatten(input) {
  const out = input.replace(/(\.\w+)?$/, "-iap.png");
  await sharp(input).flatten({ background: "#ffffff" }).removeAlpha().png().toFile(out);
  console.log(green(`flattened -> ${out} (RGB, no alpha)`));
  return true;
}
