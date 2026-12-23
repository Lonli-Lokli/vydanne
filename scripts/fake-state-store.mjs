// A fake App Store Connect for extra product pages, review submissions and nominations. It keeps state, so what a test
// reads back is what was written, and it refuses what Apple refuses. The shapes are those of Apple's OpenAPI file 4.6.1;
// the two rules marked LIVE were read on the real API on 2026-12-23. Not a test file itself.
export function stateStore({ onSale = true, words = { 'en-GB': ['cards', 'study', 'Exam'], 'de-DE': ['karten'] }, stuck = null, dropWrites = null } = {}) {
  const calls = [];
  const db = { pages: [], versions: [], locs: [], sets: [], shots: [], submissions: [], nominations: [] };
  let n = 0;
  const add = (table, row) => { const r = { id: `${table}-${++n}`, ...row }; db[table].push(r); return r; };
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const no = (status, detail) => json(status, { errors: [{ detail }] });
  const byId = (table, id) => db[table].find((r) => r.id === id);
  const out = (type, r, attributes, relationships) => ({ type, id: r.id, attributes, relationships });
  const LOCKED = ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'ACCEPTED', 'APPROVED', 'REPLACED_WITH_NEW_VERSION'];
  const versionOf = (loc) => byId('versions', loc.version);
  const attrs = ({ id, ...a }) => a;
  const drop = (table, id) => { db[table] = db[table].filter((r) => r.id !== id); return new Response(null, { status: 204 }); };
  const submission = (s) => out('reviewSubmissions', s, { state: s.state, platform: 'IOS' }, { appStoreVersionForReview: { data: s.app ? { type: 'appStoreVersions', id: s.app } : null } });
  const page = (p) => out('appCustomProductPages', p, { name: p.name, visible: p.visible, url: `https://apps.apple.com/app/id1?ppid=${p.id}` });
  const version = (v) => out('appCustomProductPageVersions', v, { version: v.version, state: v.state, deepLink: v.deepLink });
  const newVersion = (pageId, deepLink) => add('versions', { page: pageId, version: String(db.versions.filter((v) => v.page === pageId).length + 1), state: 'PREPARE_FOR_SUBMISSION', deepLink: deepLink ?? null });
  const newLoc = (versionId, a) => add('locs', { version: versionId, locale: a.locale, promo: a.promotionalText ?? null, words: [] });

  const get = (p, q) => {
    let m;
    if (p === '/v1/apps') return json(200, { data: [{ id: 'app1', attributes: { name: 'Cards' } }] });
    if (p === '/v1/appAssetLibraryRefData') return no(500, 'down');
    if (p === '/v1/apps/app1/appStoreVersions') return json(200, { data: [{ id: 'live', attributes: { versionString: '1.0', appStoreState: onSale ? 'READY_FOR_SALE' : 'PREPARE_FOR_SUBMISSION' } }] });
    if (p === '/v1/apps/app1/appCustomProductPages') return json(200, { data: db.pages.map(page) });
    if (p === '/v1/apps/app1/searchKeywords') { // LIVE: the word is the id, and the platform is required
      if (!q.get('filter[platform]')) return no(400, "Filter 'platform' is required for this operation.");
      return json(200, { data: (words[q.get('filter[locale]')] || []).map((id) => ({ type: 'appKeywords', id })) });
    }
    if (p === '/v1/reviewSubmissions') return json(200, { data: db.submissions.filter((s) => q.get('filter[state]').split(',').includes(s.state)).map(submission) });
    if (p === '/v1/nominations') { // LIVE: one state per request
      const state = q.get('filter[state]');
      if (!['DRAFT', 'SUBMITTED', 'ARCHIVED'].includes(state)) return no(400, 'Expect one of DRAFT,SUBMITTED,ARCHIVED');
      return json(200, { data: db.nominations.filter((x) => x.state === state).map((x) => out('nominations', x, attrs(x))) });
    }
    if ((m = /^\/v1\/reviewSubmissions\/([^/]+)\/items$/.exec(p))) return json(200, { data: byId('submissions', m[1]).items.map((v) => ({ id: `i-${v}`, relationships: v.startsWith('versions-') ? { appCustomProductPageVersion: { data: { id: v } } } : {} })) });
    if ((m = /^\/v1\/reviewSubmissions\/([^/]+)$/.exec(p))) return json(200, { data: submission(byId('submissions', m[1])) });
    if ((m = /^\/v1\/nominations\/([^/]+)$/.exec(p))) return json(200, { data: out('nominations', { id: m[1] }, attrs(byId('nominations', m[1]))) });
    if ((m = /^\/v1\/appCustomProductPages\/([^/]+)$/.exec(p))) return json(200, { data: page(byId('pages', m[1])) });
    if ((m = /^\/v1\/appCustomProductPages\/([^/]+)\/appCustomProductPageVersions$/.exec(p))) return json(200, { data: db.versions.filter((v) => v.page === m[1]).map(version) });
    if ((m = /^\/v1\/appCustomProductPageVersions\/([^/]+)\/appCustomProductPageLocalizations$/.exec(p))) return json(200, { data: db.locs.filter((l) => l.version === m[1]).map((l) => ({ id: l.id, attributes: { locale: l.locale } })) });
    if ((m = /^\/v1\/appCustomProductPageLocalizations\/([^/]+)(\/\w+)?$/.exec(p))) {
      const l = byId('locs', m[1]);
      if (!l) return no(404, `no localization ${m[1]}`);
      if (!m[2]) return json(200, { data: out('appCustomProductPageLocalizations', l, { locale: l.locale, promotionalText: l.promo }) });
      if (m[2] === '/searchKeywords') return json(200, { data: l.words.map((id) => ({ type: 'appKeywords', id })) });
      const sets = db.sets.filter((s) => s.loc === l.id);
      const of = (s) => db.shots.filter((x) => x.set === s.id);
      return json(200, { data: sets.map((s) => out('appScreenshotSets', s, { screenshotDisplayType: s.type }, { appScreenshots: { data: of(s).map((x) => ({ id: x.id })) } })), included: sets.flatMap(of).map((x) => out('appScreenshots', x, { fileName: x.fileName, sourceFileChecksum: x.sum })) });
    }
    if ((m = /^\/v1\/appScreenshots\/([^/]+)$/.exec(p))) return json(200, { data: { id: m[1], attributes: { assetDeliveryState: { state: stuck || 'COMPLETE', errors: [] } } } });
    return no(404, `no route ${p}`);
  };

  const write = (method, p, body) => {
    const d = body?.data;
    const a = d?.attributes || {};
    const rel = (k) => d.relationships[k].data.id;
    let m;
    if (dropWrites?.({ method, path: p, body })) return json(200, { data: { id: d.id, attributes: a } });
    if (method === 'POST' && p === '/v1/appCustomProductPages') {
      const made = add('pages', { name: a.name, visible: true });
      const inline = body.included.find((x) => x.type === 'appCustomProductPageVersions');
      const v = newVersion(made.id, inline.attributes?.deepLink);
      for (const l of body.included.filter((x) => x.type === 'appCustomProductPageLocalizations')) newLoc(v.id, l.attributes);
      return json(201, { data: page(made) });
    }
    if (method === 'POST' && p === '/v1/appCustomProductPageVersions') return json(201, { data: version(newVersion(rel('appCustomProductPage'), a.deepLink)) });
    if (method === 'POST' && p === '/v1/appCustomProductPageLocalizations') return json(201, { data: { id: newLoc(rel('appCustomProductPageVersion'), a).id } });
    if ((m = /^\/v1\/appCustomProductPageLocalizations\/([^/]+)\/relationships\/searchKeywords$/.exec(p))) {
      const l = byId('locs', m[1]);
      const ids = d.map((x) => x.id);
      if (method === 'POST' && ids.some((w) => !(words[l.locale] || []).includes(w))) return no(409, 'not a keyword of the live version');
      l.words = method === 'POST' ? [...l.words, ...ids] : l.words.filter((w) => !ids.includes(w));
      return new Response(null, { status: 204 });
    }
    if ((m = /^\/v1\/appCustomProductPageLocalizations\/([^/]+)$/.exec(p))) {
      const l = byId('locs', m[1]);
      if (LOCKED.includes(versionOf(l).state)) return no(409, 'the version cannot be edited');
      if (method === 'DELETE') { db.sets = db.sets.filter((s) => s.loc !== l.id); return drop('locs', l.id); }
      l.promo = a.promotionalText;
      return json(200, { data: { id: l.id } });
    }
    if ((m = /^\/v1\/appCustomProductPageVersions\/([^/]+)$/.exec(p))) { byId('versions', m[1]).deepLink = a.deepLink; return json(200, { data: { id: m[1] } }); }
    if ((m = /^\/v1\/appCustomProductPages\/([^/]+)$/.exec(p))) { byId('pages', m[1]).visible = a.visible; return json(200, { data: { id: m[1] } }); }
    if (method === 'POST' && p === '/v1/appScreenshotSets') {
      const loc = byId('locs', rel('appCustomProductPageLocalization'));
      if (LOCKED.includes(versionOf(loc).state)) return no(409, 'the version cannot be edited');
      return json(201, { data: { id: add('sets', { loc: loc.id, type: a.screenshotDisplayType }).id } });
    }
    if (method === 'POST' && p === '/v1/appScreenshots') return json(201, { data: { id: add('shots', { set: rel('appScreenshotSet'), fileName: a.fileName, sum: null }).id, attributes: { uploadOperations: [{ method: 'PUT', url: 'https://upload.example/x', offset: 0, length: a.fileSize }] } } });
    if ((m = /^\/v1\/appScreenshots\/([^/]+)$/.exec(p))) {
      if (method === 'DELETE') return drop('shots', m[1]);
      byId('shots', m[1]).sum = a.sourceFileChecksum;
      return json(200, { data: { id: m[1] } });
    }
    if ((m = /^\/v1\/appScreenshotSets\/([^/]+)$/.exec(p))) return drop('sets', m[1]);
    if (method === 'POST' && p === '/v1/reviewSubmissions') return json(201, { data: submission(add('submissions', { state: 'READY_FOR_REVIEW', items: [] })) });
    if (method === 'POST' && p === '/v1/reviewSubmissionItems') {
      byId('submissions', rel('reviewSubmission')).items.push(rel('appCustomProductPageVersion'));
      return json(201, { data: { id: 'item' } });
    }
    if ((m = /^\/v1\/reviewSubmissions\/([^/]+)$/.exec(p))) {
      const s = byId('submissions', m[1]);
      s.state = 'WAITING_FOR_REVIEW';
      for (const id of s.items) if (byId('versions', id)) byId('versions', id).state = 'WAITING_FOR_REVIEW';
      return json(200, { data: submission(s) });
    }
    if (method === 'POST' && p === '/v1/nominations') {
      const { submitted, ...rest } = a;
      const x = add('nominations', { ...rest, state: submitted ? 'SUBMITTED' : 'DRAFT' });
      return json(201, { data: out('nominations', x, attrs(x)) });
    }
    if ((m = /^\/v1\/nominations\/([^/]+)$/.exec(p))) {
      const { submitted, ...rest } = a;
      Object.assign(byId('nominations', m[1]), rest, submitted ? { state: 'SUBMITTED', submittedDate: '2026-12-23T00:00:00Z' } : {});
      return json(200, { data: { id: m[1] } });
    }
    return no(400, `unexpected ${method} ${p}`);
  };

  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url);
    if (u.host === 'upload.example') return new Response('', { status: 200 });
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method, path: u.pathname, body });
    return method === 'GET' ? get(u.pathname, u.searchParams) : write(method, u.pathname, body);
  };
  const writes = () => calls.filter((c) => c.method !== 'GET');
  const approve = () => { for (const s of db.submissions) s.state = 'COMPLETE'; for (const v of db.versions) if (v.state === 'WAITING_FOR_REVIEW') { for (const o of db.versions) if (o.page === v.page && o.state === 'APPROVED') o.state = 'REPLACED_WITH_NEW_VERSION'; v.state = 'APPROVED'; } };
  return { calls, writes, fetchImpl, db, add, approve };
}
