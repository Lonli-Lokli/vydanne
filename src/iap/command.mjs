// The `iap` command's shell, shared by both stores and by `push`: run a writer (`runAscIap` or `runPlayIap`)
// and turn its three refusals into a printed reason and a failed command. Anything else is a bug and is thrown.
import { red, yellow } from "../util.mjs";
import { IapTextError } from "./local.mjs";
import { IapStoreRefusal, IapWriteError } from "./asc.mjs";

const REFUSALS = [IapTextError, IapStoreRefusal, IapWriteError];

/**
 * Runs `writer(config, client, opts)`; `true` when it finished, `false` (with the reason printed) when refused.
 * `note` is printed after a run that had products to compare.
 */
export async function iapCommand(writer, config, client, opts = {}, { note } = {}) {
  try {
    const { plans } = await writer(config, client, opts);
    if (note && plans.length) console.log(yellow(note));
    return true;
  } catch (e) {
    if (!REFUSALS.some((C) => e instanceof C)) throw e;
    console.error(red(e.message));
    return false;
  }
}
