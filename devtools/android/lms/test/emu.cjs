// DUET STEM LMS app – the Android app's native side, emulated in Node for browser tests (Playwright, Chromium).
// It does what LmsActivity / LmsServer / LmsStore do in the app, with the same rules and the same bridge messages:
//  - the page is https://duetpower.in/lms/ (as in the app), and the LMS front end comes from the app's own copy
//    (index.html gets duet-app.js added at the top of <head>);
//  - downloaded media are answered from the store (with byte ranges for video), online or offline;
//  - API calls go "to the internet": here a local copy of the LMS (PHP) – cookies and all; other media come from a
//    fake internet that answers any picture / video / model address with a small real file;
//  - offline: everything else fails like a phone with no network;
//  - the bridge: window.DuetNative.info(key) and post(key, id, cmd, json) in EVERY frame (as Android's
//    addJavascriptInterface), doing nothing without this run's key; answers through DuetApp._reply / DuetApp._event;
//  - the store's rules: RESERVE free space before every file (else every waiting lesson stops with "space"), files of
//    the LMS saved / opened by the app itself (saveUrl / openUrl), sign-out wipe of the app's own copies;
//  - the WebView's User-Agent ends with "DuetStemLmsApp/<version>" (LmsActivity), so requests to the LMS carry it.
const fs = require('fs'), path = require('path'), http = require('http'), zlib = require('zlib'), crypto = require('crypto');

const LMS = 'https://duetpower.in/lms/';
const FRONT = /^(index\.html|assets\/.+|js\/.+|content\/[^/]+\.json|media\/covers\/.+)$/;
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm', glb: 'model/gltf-binary', woff2: 'font/woff2' };
const mime = (p) => MIME[(p.split('?')[0].split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

// a real little PNG (w x h, one colour), padded with a text chunk so files have different, plausible sizes
function png(w, h, rgb, pad) {
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const row = Buffer.alloc(1 + w * 3); for (let x = 0; x < w; x++) { row[1 + x * 3] = rgb[0]; row[2 + x * 3] = rgb[1]; row[3 + x * 3] = rgb[2]; }
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('tEXt', Buffer.from('Comment\0' + 'x'.repeat(pad))), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

class Emu {
  /** o: { appDir, appJs, local (http://127.0.0.1:port), storeDir, video (a small video file), log } */
  constructor(o) {
    this.key = crypto.randomBytes(16).toString('hex');   // as LmsServer: a new key every app run, only in index.html
    Object.assign(this, { refused: 0, online: true, unmetered: true, wifiOnly: true, zoom: 100, calls: [], net: [], ops: [], pages: new Set(), drop: null, hang: null, slow: 0, free: 5e9, held: [] }, o);
    fs.mkdirSync(this.storeDir, { recursive: true });
    this.idxFile = path.join(this.storeDir, 'index.json');
    this.idx = fs.existsSync(this.idxFile) ? JSON.parse(fs.readFileSync(this.idxFile, 'utf8')) : { files: {}, groups: {} };
    this.queue = []; this.running = false;
  }
  save() { fs.writeFileSync(this.idxFile, JSON.stringify(this.idx)); }
  info() { return { platform: 'android', app: '1.0.0-test', vc: 1, online: this.online, unmetered: this.unmetered, wifiOnly: this.wifiOnly, zoom: this.zoom, api: 36 }; }

  /** the fake internet: any picture / video / 3D address gets a small real file (the same one every time) */
  internet(url) {
    const u = new URL(url), ext = (u.pathname.split('.').pop() || '').toLowerCase();
    const h = crypto.createHash('sha1').update(url).digest();
    if (/^(png|jpe?g|webp|gif)$/.test(ext)) return { type: mime(u.pathname), body: png(32 + (h[0] & 31), 24 + (h[1] & 15), [h[2], h[3], h[4]], 2000 + h[5] * 120) };
    if (/^(mp4|webm|m4v)$/.test(ext)) return { type: 'video/webm', body: fs.readFileSync(this.video) };
    if (ext === 'glb') return { type: 'model/gltf-binary', body: Buffer.concat([Buffer.from('glTF'), crypto.createHash('sha256').update(url).digest(), Buffer.alloc(4000 + h[6] * 40)]) };
    if (ext === 'svg') return { type: 'image/svg+xml', body: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>') };
    return null;
  }

  async attach(ctx) {
    this.ctx = ctx;
    await ctx.exposeBinding('__duetPost', (src, key, id, cmd, args) => {
      if (key !== this.key) { this.refused++; return; }            // LmsActivity.Bridge.post: no key, nothing done
      this.post(src.page, id, cmd, JSON.parse(args || '{}')).catch((e) => console.log('emu error', cmd, e));
    });
    // the bridge object in every frame (Android puts it in each one); info() answers only with this run's key
    await ctx.addInitScript((K) => { (function () { const k0 = K; window.DuetNative = { info: function (k) { return k === k0 && window.__duetInfo ? window.__duetInfo : '{}'; }, post: function (k, i, c, a) { window.__duetPost(k, i, c, a); } }; })(); }, this.key);
    await ctx.route('**/*', (r) => this.route(r));
    ctx.on('page', (p) => this.pages.add(p));
  }
  page(p) { this.pages.add(p); return p; }
  async event(name, d) { for (const p of this.pages) { if (p.isClosed()) { this.pages.delete(p); continue; } await p.evaluate(([n, x]) => { window.__duetInfoSet && window.__duetInfoSet(x.__info); if (window.DuetApp) window.DuetApp._event(n, x); }, [name, Object.assign({}, d, { __info: JSON.stringify(this.info()) })]).catch(() => {}); } }
  async setOnline(on, unmetered = true) { this.net.push('--- ' + (on ? 'online' : 'offline')); this.online = on; this.unmetered = unmetered; await this.event('net', { online: on, unmetered }); if (on) this.kick(); }

  /* ------------- what LmsServer.serve does ------------- */
  async route(r) {
    const req = r.request(), url = req.url();
    try {
      if (url.startsWith(LMS)) {
        const rel = decodeURIComponent(new URL(url).pathname.slice(new URL(LMS).pathname.length)) || 'index.html';
        if (rel === 'js/duet-app.js') return r.fulfill({ status: 200, headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' }, body: fs.readFileSync(this.appJs) });
        const f = path.join(this.appDir, rel);
        if (req.method() === 'GET' && FRONT.test(rel) && f.startsWith(this.appDir + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) {
          let body = fs.readFileSync(f);
          if (rel === 'index.html') body = Buffer.from(this.inject(body.toString('utf8')));
          return r.fulfill({ status: 200, headers: { 'Content-Type': mime(rel), 'Cache-Control': 'no-cache' }, body });
        }
      }
      if (this.pagesOut && this.pagesOut[url]) return r.fulfill({ status: 200, headers: { 'Content-Type': 'text/html' }, body: this.pagesOut[url] });   // a test page of another site
      if (req.method() === 'GET' && this.idx.files[url]) return this.serveStored(r, url);
      if (!this.online) { this.net.push('X ' + url); return r.abort('internetdisconnected'); }
      if (this.hang && this.hang.test(url)) { this.net.push('HANG ' + url); this.held.push(r); return; }   // lie-fi: no answer, ever
      if (url.startsWith(LMS)) return this.forward(r, url);
      const x = this.internet(url);
      this.net.push((x ? '200 ' : '404 ') + url);
      if (x) return r.fulfill({ status: 200, headers: { 'Content-Type': x.type, 'Content-Length': String(x.body.length), 'Access-Control-Allow-Origin': '*' }, body: x.body });
      if (/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url)) return r.fulfill({ status: 404, body: '' });
      return r.abort('blockedbyclient');   // everything else on the internet (YouTube, Sketchfab, fonts …) is never contacted
    } catch (e) { console.log('route error', url, e.message); return r.abort('failed').catch(() => {}); }
  }
  inject(html) {
    const shim = `<script>window.__duetInfo=${JSON.stringify(JSON.stringify(this.info()))};window.__duetInfoSet=function(s){window.__duetInfo=s};</script>`;
    // the app adds exactly these two script tags (LmsServer → LmsCore.inject); the shim stands in for the app's state
    return html.replace(/<head>/i, '<head>' + shim + `<script>window.__duetKey=${JSON.stringify(this.key)}</script><script src="./js/duet-app.js?v=a2"></script>`);
  }
  serveStored(r, url) {
    const e = this.idx.files[url], buf = fs.readFileSync(path.join(this.storeDir, e.f));
    const range = r.request().headers()['range'];
    const m = range && /bytes=(\d*)-(\d*)/.exec(range);
    if (m) {
      const s = m[1] === '' ? 0 : +m[1], en = m[2] === '' ? buf.length - 1 : Math.min(+m[2], buf.length - 1);
      return r.fulfill({ status: 206, headers: { 'Content-Type': e.t, 'Content-Range': `bytes ${s}-${en}/${buf.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': String(en - s + 1) }, body: buf.subarray(s, en + 1) });
    }
    return r.fulfill({ status: 200, headers: { 'Content-Type': e.t, 'Content-Length': String(buf.length), 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*' }, body: buf });
  }
  /** "the internet" for the LMS itself: the local copy, with the request's own cookies and body */
  async forward(r, url) {
    const req = r.request(), h = await req.allHeaders();
    const u = new URL(url), target = new URL(this.local); target.pathname = u.pathname; target.search = u.search;
    const op = h['x-duet-op'];
    h['user-agent'] = (h['user-agent'] || 'Mozilla/5.0') + ' DuetStemLmsApp/1.0.0-test';   // as the app's web view sends it
    // the sign-in cookie from the browser's own cookie jar for this address (as the web view sends it): the request's
    // reported headers can carry a stale cookie under interception, which would start a new session on the server
    const jar = await this.ctx.cookies(url).catch(() => null);
    if (jar) { if (jar.length) h.cookie = jar.map((c) => c.name + '=' + c.value).join('; '); else delete h.cookie; }
    const body = req.postDataBuffer();
    if (op) this.ops.push({ op, a: u.searchParams.get('a'), body: body ? body.toString('utf8') : '' });
    if (this.slow) await new Promise((ok) => setTimeout(ok, this.slow));
    const res = await new Promise((ok, no) => {
      const hh = {}; for (const [k, v] of Object.entries(h)) if (!/^(host|connection|content-length|accept-encoding)$/i.test(k) && !k.startsWith(':')) hh[k] = v;
      if (body) hh['content-length'] = String(body.length);
      const q = http.request(target, { method: req.method(), headers: hh }, (s) => { const b = []; s.on('data', (c) => b.push(c)); s.on('end', () => ok({ status: s.statusCode, headers: s.headers, body: Buffer.concat(b) })); });
      q.on('error', no); if (body) q.write(body); q.end();
    });
    this.net.push(res.status + ' ' + url.replace(LMS, '') + (op ? ' op' : ''));
    // a lost answer: the server did the request, the phone never heard back
    if (this.drop && this.drop.test(url)) { this.drop = null; this.net.push('LOST ' + url); return r.abort('connectionreset'); }
    const out = {}; for (const [k, v] of Object.entries(res.headers)) { if (/^(transfer-encoding|connection|content-encoding)$/i.test(k)) continue; out[k] = Array.isArray(v) ? v.join('\n') : String(v); }
    return r.fulfill({ status: res.status, headers: out, body: res.body });
  }

  /* ------------- what the bridge commands do (LmsActivity.Bridge + LmsStore) ------------- */
  async post(page, id, cmd, a) {
    this.calls.push({ cmd, a: cmd === 'save' ? Object.assign({}, a, { b64: (a.b64 || '').length + ' chars' }) : a, data: cmd === 'save' ? a.b64 : undefined });
    let r = { ok: true };
    if (cmd === 'list') r = this.list();
    else if (cmd === 'sizes') { r = { sizes: {} }; for (const u of a.urls || []) { const e = this.idx.files[u]; const x = e ? null : (this.online ? this.internet(u) : null); r.sizes[u] = e ? e.z : x ? x.body.length : -1; } }
    else if (cmd === 'dl') r = this.dl(a);
    else if (cmd === 'stop') { const g = this.idx.groups[a.id]; if (g && g.st !== 'done') { g.st = 'stopped'; this.save(); } this.queue = this.queue.filter((x) => x !== a.id); }
    else if (cmd === 'del') r = this.del(a.ids || []);
    else if (cmd === 'set') { if ('wifiOnly' in a) this.wifiOnly = !!a.wifiOnly; if ('zoom' in a) this.zoom = +a.zoom; if (this.wifiOnly === false) this.kick(); }
    else if (cmd === 'save') r = (a.b64 || '').length > 14e6 ? { ok: false, err: 'big' } : { ok: true, name: a.name, uri: 'content://downloads/test/' + encodeURIComponent(a.name) };
    else if (cmd === 'saveUrl' || cmd === 'openUrl') {
      // LmsActivity.saveUrl / openUrl: only files of duetpower.in; from the store when downloaded, else from the network
      const u = String(a.url || '').split('#')[0];
      if (!u.startsWith('https://duetpower.in/')) r = { ok: false, err: 'bad' };
      else if (this.idx.files[u]) r = cmd === 'saveUrl' ? { ok: true, name: a.name || u.split('/').pop(), uri: 'content://downloads/test/1' } : { ok: true, how: 'device' };
      else if (!this.online) r = { ok: false, err: 'offline' };
      else r = cmd === 'saveUrl' ? { ok: true, name: a.name || decodeURIComponent(u.split('?')[0].split('/').pop()), uri: 'content://downloads/test/2' } : { ok: true, how: 'net' };
    }
    else if (cmd === 'wipe') r = { ok: true, n: 0 };
    else if (cmd === 'open') r = { ok: true, how: /^https:\/\/duetpower\.in\/robotics\/lab\//.test(a.url) ? 'browser' : 'browser' };
    await page.evaluate(([i, x]) => window.DuetApp && window.DuetApp._reply(i, x), [id, r]).catch(() => {});
  }
  list() {
    const used = Object.values(this.idx.files).reduce((x, e) => x + e.z, 0);
    return { groups: Object.entries(this.idx.groups).map(([id, g]) => Object.assign({ id }, g, { urls: undefined })), stored: Object.keys(this.idx.files), used, free: this.free };
  }
  dl(a) {
    if (this.free < Emu.RESERVE) return { error: 'space' };               // Bridge "dl": the device is already full
    if (!a.id || !Array.isArray(a.urls)) return { error: 'bad' };
    const g = this.idx.groups[a.id] || {};
    Object.assign(g, { title: a.title || '', urls: a.urls, data: a.data || {}, of: a.urls.length, n: a.urls.filter((u) => this.idx.files[u]).length, st: 'queued', mobile: !!a.mobile, at: Date.now() });
    g.b = a.urls.reduce((x, u) => x + (this.idx.files[u] ? this.idx.files[u].z : 0), 0);
    this.idx.groups[a.id] = g; this.save();
    if (!this.queue.includes(a.id)) this.queue.push(a.id);
    this.kick(); return { ok: true };
  }
  del(ids) {
    for (const id of ids) delete this.idx.groups[id];
    this.queue = this.queue.filter((x) => !ids.includes(x));
    const keep = new Set(); for (const g of Object.values(this.idx.groups)) for (const u of g.urls || []) keep.add(u);
    let freed = 0;
    for (const [u, e] of Object.entries(this.idx.files)) if (!keep.has(u)) { freed += e.z; try { fs.unlinkSync(path.join(this.storeDir, e.f)); } catch (x) { /* gone */ } delete this.idx.files[u]; }
    this.save(); return { ok: true, freed };
  }
  kick() { if (!this.running) this.run().catch((e) => console.log('dl error', e)); }
  async run() {
    this.running = true;
    try {
      while (this.queue.length) {
        const id = this.queue[0], g = this.idx.groups[id];
        if (!g || g.st === 'stopped') { this.queue.shift(); continue; }
        if (this.wifiOnly && !this.unmetered && !g.mobile) { if (g.st !== 'wait-wifi') { g.st = 'wait-wifi'; this.save(); await this.event('dl', this.pub(id)); } return; }
        if (!this.online) { g.st = 'queued'; return; }
        g.st = 'run'; let failed = 0;
        for (const u of g.urls) {
          if (this.idx.groups[id] !== g || g.st === 'stopped') break;          // deleted or stopped meanwhile (LmsStore: stopCurrent)
          if (this.idx.files[u]) continue;
          const x = this.online ? this.internet(u) : null;
          await new Promise((ok) => setTimeout(ok, 15));
          if (!x) { failed++; continue; }
          if (this.free < Emu.RESERVE + x.body.length) { await this.outOfSpace(); return; }   // LmsStore.work: before every file
          const f = crypto.createHash('sha1').update(u).digest('hex') + '.' + ((u.split('?')[0].split('.').pop() || 'bin').slice(0, 5));
          fs.writeFileSync(path.join(this.storeDir, f), x.body);
          this.idx.files[u] = { f, z: x.body.length, t: x.type };
          g.n = g.urls.filter((v) => this.idx.files[v]).length; g.b = g.urls.reduce((s, v) => s + (this.idx.files[v] ? this.idx.files[v].z : 0), 0);
          await this.event('dl', this.pub(id));
        }
        if (this.idx.groups[id] !== g || g.st === 'stopped') { if (this.queue[0] === id) this.queue.shift(); continue; }
        g.st = failed ? 'err' : 'done'; g.failed = failed; this.save(); this.queue.shift();
        await this.event('dl', this.pub(id));
      }
    } finally { this.running = false; }
  }
  /** LmsStore.outOfSpace: every waiting lesson stops ("space"), the queue is emptied */
  async outOfSpace() {
    const ids = this.queue.slice(); this.queue = [];
    for (const id of ids) { const g = this.idx.groups[id]; if (g && g.st !== 'done') g.st = 'space'; }
    this.save(); for (const id of ids) await this.event('dl', this.pub(id));
  }
  pub(id) { const g = this.idx.groups[id]; if (!g) return { id, st: 'gone' }; return { id, st: g.st, n: g.n, of: g.of, b: g.b, tb: g.tb || 0, failed: g.failed || 0, title: g.title, data: g.data }; }
}
Emu.RESERVE = 50 * 1024 * 1024;
module.exports = { Emu, LMS, png };
