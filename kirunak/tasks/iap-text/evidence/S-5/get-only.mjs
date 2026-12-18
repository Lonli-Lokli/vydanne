// S-5: preloaded with `node --import` into the real bin, so a KatyaFM dry run can send nothing but reads. fetch refuses
// anything but a GET (the one POST let through is Google's OAuth token exchange) and counts what was sent. It prints
// no key or token.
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
process.on("exit", (code) => {
  process.stderr.write(`[get-only] store requests sent: ${sent.length}, all GET: ${sent.every((m) => m === "GET")}, exit ${code}\n`);
});
