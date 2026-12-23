import { green, yellow, red } from "./util.mjs";

/** The answer's body, or an error with Apple's own words. A failed read must never look like an empty store. */
export function must(res, what) {
  if (res.status < 300) return res.json;
  const why = (res.json?.errors || []).map((e) => e.detail || e.title).join("; ") || JSON.stringify(res.json).slice(0, 200);
  throw new Error(`${what}: HTTP ${res.status} ${why}`);
}

const UNDER_REVIEW = ["WAITING_FOR_REVIEW", "IN_REVIEW", "UNRESOLVED_ISSUES", "CANCELING", "COMPLETING"];

/**
 * Send custom product page versions to App Review, on their own: `items` are `{ id, label }`.
 *
 * THE ONE RULE: nothing else may travel with them. A review submission is a basket, and an app version somebody
 * is still preparing can already be lying in one. So a basket holding anything but these pages is left alone and
 * a new one is made, and the basket is read once more just before it is sent.
 *
 * Apple keeps at most two submissions per platform under review, one with an app version and one without
 * ("Overview of submitting for review"), so while other pages or events are waiting there is no room.
 */
export async function sendForReview(client, items, platform = "IOS") {
  const ours = new Set(items.map((i) => i.id));
  const itemsOf = async (id) => must(await client.get(`/v1/reviewSubmissions/${id}/items?include=appCustomProductPageVersion&limit=200`), "read the submission's items")
    .data.map((x) => x.relationships?.appCustomProductPageVersion?.data?.id ?? null);

  const { data: open } = must(await client.get(
    `/v1/reviewSubmissions?filter[app]=${client.appId}&filter[platform]=${platform}&filter[state]=READY_FOR_REVIEW,${UNDER_REVIEW.join(",")}&include=appStoreVersionForReview&limit=200`,
  ), "read the review submissions");
  const waiting = open.find((s) => UNDER_REVIEW.includes(s.attributes.state) && !s.relationships?.appStoreVersionForReview?.data);
  if (waiting) {
    console.error(red(`  refusing to send: a submission without an app version is already ${waiting.attributes.state}, and Apple allows one at a time.`));
    console.error("  The pages stay as drafts. Run this again once that review has ended.");
    return false;
  }

  let id = null;
  let inside = [];
  for (const s of open.filter((x) => x.attributes.state === "READY_FOR_REVIEW")) {
    const held = await itemsOf(s.id);
    if (held.every((x) => ours.has(x))) { id = s.id; inside = held; break; }
    console.log(yellow("  an unsent submission holds other items: left alone, the pages go in one of their own"));
  }
  if (!id) {
    id = must(await client.post("/v1/reviewSubmissions", {
      data: { type: "reviewSubmissions", attributes: { platform }, relationships: { app: { data: { type: "apps", id: client.appId } } } },
    }), "create the review submission").data.id;
  }
  for (const item of items.filter((i) => !inside.includes(i.id))) {
    must(await client.post("/v1/reviewSubmissionItems", {
      data: {
        type: "reviewSubmissionItems",
        relationships: {
          reviewSubmission: { data: { type: "reviewSubmissions", id } },
          appCustomProductPageVersion: { data: { type: "appCustomProductPageVersions", id: item.id } },
        },
      },
    }), `add ${item.label} to the submission`);
  }
  if (!client.dryRun) {
    const held = await itemsOf(id);
    if (held.length !== ours.size || !held.every((x) => ours.has(x))) {
      console.error(red(`  refusing to send: the submission holds ${held.length} item(s), not just the ${ours.size} page(s) asked for. Nothing was sent.`));
      return false;
    }
  }
  must(await client.patch(`/v1/reviewSubmissions/${id}`, { data: { type: "reviewSubmissions", id, attributes: { submitted: true } } }), "send the submission");
  if (client.dryRun) return true;
  const { data: sent } = must(await client.get(`/v1/reviewSubmissions/${id}`), "read the submission back");
  if (!UNDER_REVIEW.includes(sent.attributes.state)) {
    console.error(red(`  Apple still shows the submission as ${sent.attributes.state}: it was not sent.`));
    return false;
  }
  console.log(green(`  sent to App Review: ${items.map((i) => i.label).join(", ")} (${sent.attributes.state})`));
  return true;
}
