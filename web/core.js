'use strict';
/* ===== PDF Muharrir — core: state, pages, canvas, tools, history, layers ===== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
fabric.Object.prototype.transparentCorners = false;
fabric.Object.prototype.cornerColor = '#00695a';
fabric.Object.prototype.cornerStrokeColor = '#fff';
fabric.Object.prototype.borderColor = '#00695a';
fabric.Object.prototype.cornerSize = 9;
fabric.Object.prototype.padding = 2;

const PROPS = ['kind', 'layer', 'lname', 'hid', 'lk', 'uid', 'link', 'wm', 'srcText'];
const FONTS = { Sans: 'LSans', Serif: 'LSerif', Mono: 'LMono' };
const FONT_FAM = { LSans: 'Sans', LSerif: 'Serif', LMono: 'Mono' };
const KIND_NAMES = { text: 'Matn', edit: 'Tahrirlangan matn', whiteout: 'Oq bo\'yoq', rect: 'To\'rtburchak', ellipse: 'Ellips', line: 'Chiziq', arrow: 'Strelka', pen: 'Qalam', highlight: 'Highlight', image: 'Rasm', signature: 'Imzo', stamp: 'Shtamp', note: 'Izoh', mark: 'Belgi', watermark: 'Suv belgisi', pagenum: 'Raqam', redact: 'Maxfiylash', group: 'Guruh', date: 'Sana' };

const S = {
  docs: {}, base: null, pages: [], cur: 0, zoom: 1, zoomMode: 'fitw', tool: 'select', name: '',
  layers: [{ id: 'L1', name: 'Qatlam 1', visible: true, locked: false }], curLayer: 'L1',
  meta: { title: '', author: '', subject: '', keywords: '' }, ocgExport: true,
  formVals: {}, flatten: false, dirty: false, mute: 0, clip: null, cols: (() => { try { return +localStorage.getItem('pdfm.cols') || 1; } catch (e) { return 1; } })(),
  def: { stroke: '#d62828', fill: '', sw: 2, font: 'Sans', size: 16, color: '#111111', hl: '#ffe500', pen: 3 }
};
let UID = Date.now() % 100000;
const nid = p => p + (UID++).toString(36);
const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
const vdims = p => { const R = rotOf(p); return R % 180 ? [p.h, p.w] : [p.w, p.h]; };
const rotOf = p => ((p.baseRot + p.rot) % 360 + 360) % 360;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- toast / busy ---------- */
function toast(msg, err) { const d = document.createElement('div'); d.className = 'tst' + (err ? ' err' : ''); d.textContent = msg; $('#toast').append(d); setTimeout(() => d.remove(), err ? 6000 : 3200); }
function busy(t) { if (t === false) { $('#busy').hidden = true; return; } $('#busyT').textContent = t || 'Ishlanmoqda…'; $('#busy').hidden = false; }

/* ---------- layer helpers ---------- */
const layerOf = id => S.layers.find(l => l.id === id) || S.layers[0];
const layerIdx = id => Math.max(0, S.layers.findIndex(l => l.id === id));
function ensureLayer(name, extra = {}) {
  let l = S.layers.find(x => x.name === name);
  if (!l) { l = { id: nid('L'), name, visible: true, locked: false, ...extra }; S.layers.push(l); }
  return l;
}
function applyState(o) { // effective visibility & locks from object + layer
  const L = layerOf(o.layer);
  o.visible = !o.hid && L.visible;
  const lock = !!(o.lk || L.locked);
  o.selectable = !lock; o.evented = !lock && S.tool === 'select';
  o.hoverCursor = lock ? 'default' : 'move';
}
function sortLayers(fc) {
  const objs = fc.getObjects().slice();
  const idx = new Map(objs.map((o, i) => [o, i]));
  objs.sort((a, b) => (layerIdx(a.layer) - layerIdx(b.layer)) || (idx.get(a) - idx.get(b)));
  let ch = false; objs.forEach((o, i) => { if (fc._objects[i] !== o) ch = true; });
  if (ch) { fc._objects = objs; fc.requestRenderAll(); }
}
function refreshAllStates() { for (const p of S.pages) if (p.fc) { p.fc.getObjects().forEach(applyState); sortLayers(p.fc); p.fc.requestRenderAll(); } }

/* ---------- loading ---------- */
async function readFile(f) { return new Uint8Array(await f.arrayBuffer()); }
function askPassword(reason) {
  return new Promise(res => {
    dialog({
      title: 'Parol talab qilinadi', body: `<p class="note">${reason === 2 ? 'Parol noto\'g\'ri. Qayta kiriting.' : 'Bu PDF parol bilan himoyalangan.'}</p><div class="fld"><label>Parol</label><input type="password" id="pw" autofocus></div>`,
      actions: [{ t: 'Bekor', v: null }, { t: 'Ochish', pri: 1, v: () => $('#pw').value }]
    }).then(res);
  });
}
async function openPdfDoc(bytes, name) {
  const id = nid('d');
  const task = pdfjsLib.getDocument({ data: bytes.slice(0), standardFontDataUrl: 'lib/fonts/', isEvalSupported: false });
  let pass = null;
  task.onPassword = (cb, reason) => askPassword(reason).then(p => { if (p == null) task.destroy(); else { pass = p; cb(p); } });
  const pdf = await task.promise;
  const d = { id, name, bytes, pdf, pass, occ: null };
  try { d.occ = await pdf.getOptionalContentConfig(); } catch (e) { }
  S.docs[id] = d;
  const list = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i); const v = pg.view;
    list.push({ id: nid('p'), src: id, idx: i - 1, baseRot: pg.rotate || 0, rot: 0, w: v[2] - v[0], h: v[3] - v[1], view: v.slice(), json: null });
  }
  return { d, list };
}
/* Before replacing the open document: if it has unsaved work, ask — save it, drop it, or stay. */
async function keepOrSave() {
  if (!S.pages.length || !S.dirty) return true;
  busy(false);
  const r = await dialog({ title: 'Saqlanmagan o\'zgarishlar', body: `<p><b>${esc(S.name || 'hujjat')}.pdf</b> da saqlanmagan o'zgarishlar bor.</p><p class="hint">Yangi hujjat ochilgach, eskisi xotiradan to'liq tozalanadi — kompyuter sekinlashmaydi.</p>`,
    actions: [{ t: 'Bekor', v: null }, { t: 'Saqlamasdan', dng: 1, v: 'drop' }, { t: 'Saqlash', pri: 1, v: 'save' }] });
  if (r === 'drop') return true;
  if (r === 'save') { await savePdf(); return !S.dirty; }
  return false;
}
async function openPdf(file) {
  if (!(await keepOrSave())) return;
  busy('PDF ochilmoqda…');
  try {
    const bytes = await readFile(file);
    const { d, list } = await openPdfDoc(bytes, file.name);
    resetDoc(d.id);
    S.base = d.id; S.name = file.name.replace(/\.pdf$/i, '');
    try { const info = await d.pdf.getMetadata(); const I = info.info || {}; S.meta = { title: I.Title || '', author: I.Author || '', subject: I.Subject || '', keywords: I.Keywords || '' }; } catch (e) { }
    S.pages = list;
    await afterOpen();
    toast(`${list.length} sahifali hujjat ochildi`);
  } catch (e) { console.error(e); toast('PDF ochilmadi: ' + (e.message || e), 1); }
  busy(false);
}
async function addPdfs(files, at) { // merge
  busy('PDF qo\'shilmoqda…');
  try {
    syncAll();
    let pos = at == null ? S.pages.length : at; let total = 0;
    for (const f of files) {
      const { list } = await openPdfDoc(await readFile(f), f.name);
      S.pages.splice(pos, 0, ...list); pos += list.length; total += list.length;
    }
    if (!S.name) S.name = files[0].name.replace(/\.pdf$/i, '');
    buildPages(); commit(); toast(`${total} ta sahifa qo'shildi`);
  } catch (e) { console.error(e); toast('Qo\'shib bo\'lmadi: ' + e.message, 1); }
  busy(false);
}
function resetDoc(keep) {
  for (const p of S.pages) { if (p.fc) { try { p.fc.dispose(); } catch (e) { } p.fc = null; } p.task?.cancel?.(); p.rendered = 0; dropHd(p); if (p.bg) p.bg.width = p.bg.height = 0; p.json = null; p._txt = p._an = p._jo = null; }
  RQ.flush();
  if (typeof OBJ !== 'undefined') { OBJ.cache.clear(); OBJ.sel.clear(); OBJ.selPage = null; OBJ.hover = null; OBJ.drag = null; $('#objbar')?.remove(); }
  UI._td?.clear?.();
  const kd = keep && S.docs[keep];
  for (const d of Object.values(S.docs)) if (d !== kd) { try { d.pdf.destroy(); } catch (e) { } d._lib = null; d.bytes = null; }
  S.docs = kd ? { [keep]: kd } : {}; S.path = null; S.base = null; S.pages = []; S.cur = 0; S.formVals = {}; S.flatten = false;
  S.layers = [{ id: 'L1', name: 'Qatlam 1', visible: true, locked: false }]; S.curLayer = 'L1';
  S.meta = { title: '', author: '', subject: '', keywords: '' };
  H.stack = []; H.i = -1; S.dirty = false;
}
async function afterOpen() {
  S.zoomMode = 'fitw'; buildPages(); fitZoom(); const V = $('#viewer'); V.scrollTop = 0; V.scrollLeft = 0; H.stack = []; H.i = -1; commit(); S.dirty = false;
  $('#welcome').hidden = true; updDocName(); UI.refresh();
}
async function newBlank(w = 595.28, h = 841.89, n = 1) {
  if (!(await keepOrSave())) return;
  resetDoc(); S.name = 'yangi-hujjat';
  for (let i = 0; i < n; i++) S.pages.push({ id: nid('p'), src: null, idx: 0, baseRot: 0, rot: 0, w, h, json: null });
  afterOpen();
}
function updDocName() { $('#docname').textContent = S.name ? S.name + '.pdf' : ''; document.title = S.name ? S.name + ' — PDF Muharrir' : 'PDF Muharrir'; }

/* ---------- pages DOM ---------- */
const pagesEl = () => $('#pages');
let io = null, ioFar = null;
/* Pages are virtualised: a page's editor canvas (fabric) and its rendered background exist only while it is
   near the viewport. Far pages keep their objects as JSON and free their canvases, so big PDFs stay smooth. */
function buildPages() {
  syncAll();
  for (const p of S.pages) { if (p.fc) { p.fc.dispose(); p.fc = null; } p.task?.cancel?.(); p.rendered = 0; p.vis = false; }
  const box = pagesEl(); box.innerHTML = ''; RQ.flush();
  io?.disconnect(); ioFar?.disconnect();
  const byEl = el => S.pages.find(x => x.el === el);
  io = new IntersectionObserver(es => { for (const e of es) { const p = byEl(e.target); if (!p) continue; p.vis = e.isIntersecting; if (e.isIntersecting) pageNear(p); else { if (p !== curPage()) evictFc(p); dropHd(p); } } }, { root: $('#viewer'), rootMargin: '700px 400px' });
  ioFar = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting) continue; const p = byEl(e.target); if (p) pageFar(p); } }, { root: $('#viewer'), rootMargin: '2600px 1600px' });
  const frag = document.createDocumentFragment();
  S.pages.forEach((p, i) => {
    const el = document.createElement('div'); el.className = 'page'; el.dataset.id = p.id; p.el = el;
    const lab = document.createElement('span'); lab.className = 'pl'; lab.textContent = i + 1;
    const bg = document.createElement('canvas'); bg.className = 'bg'; p.bg = bg;
    el.append(lab, bg); frag.append(el); sizePage(p);
  });
  box.append(frag); layoutCols();
  S.pages.forEach(p => { io.observe(p.el); ioFar.observe(p.el); });
  if (S.cur >= S.pages.length) S.cur = Math.max(0, S.pages.length - 1);
  setCur(S.cur, true);
  UI.thumbs(); updPageNav();
}
function pageNear(p) {
  ensureFc(p); renderBg(p);
  if (S.tool === 'pdfobj') drawObjLayer(p);
  if (S.tool === 'edittext') Tools.pageTextItems(p);
}
function pageFar(p) {
  if (p === curPage()) return;
  evictFc(p);
  p.task?.cancel?.(); p.rendered = 0; p.bgKey = null; dropHd(p); if (p.bg && p.bg.width > 1) { p.bg.width = p.bg.height = 1; }
  p.el?.querySelector('canvas.objlay')?.remove(); p.el?.querySelectorAll('.titem').forEach(x => x.remove()); p._ti = 0;
}
function ensureFc(p) {
  if (p.fc || !p.el) return p.fc;
  const cv = document.createElement('canvas'); p.el.insertBefore(cv, (p.hd || p.bg).nextSibling);
  mkFabric(p, cv); p._retina = fcRetina(p); sizePage(p); return p.fc;
}
function evictFc(p) {
  const fc = p.fc; if (!fc || p._ld) return;
  const a = fc.getActiveObject(); if (a || fc.isDrawingMode && fc._isCurrentlyDrawing) return;
  if (p.dirty) { p.json = serialize(p); p.dirty = false; }
  const low = fc.lowerCanvasEl; fc.dispose(); low?.remove(); p.el?.querySelector('.canvas-container')?.remove(); p.fc = null;
}
/* run fn(canvas) on a page's objects whether or not its live canvas is loaded */
async function withPC(p, fn) {
  if (p.fc) { if (p._ld) await p._ld; const r = await fn(p.fc); p.dirty = true; p.fc.requestRenderAll(); UI.thumbDirty(p); return r; }
  const [vw, vh] = vdims(p); const t = new fabric.StaticCanvas(null, { width: vw, height: vh, renderOnAddRemove: false });
  await new Promise(res => { S.mute++; t.loadFromJSON(p.json || '{"objects":[]}', () => { S.mute--; res(); }); });
  const r = await fn(t); p.json = JSON.stringify(t.toJSON(PROPS)); t.dispose(); UI.thumbDirty(p); return r;
}
const pageObjs = p => p.fc ? p.fc.getObjects() : (p._jo && p._jk === p.json ? p._jo : (p._jk = p.json, p._jo = p.json ? (JSON.parse(p.json).objects || []) : []));
function sizePage(p) {
  const [vw, vh] = vdims(p), z = S.zoom;
  p.el.style.width = vw * z + 'px'; p.el.style.height = vh * z + 'px';
  if (p.fc) { const w = p.el.querySelector('.canvas-container'); if (w) w.style.transform = ''; p.fc.setDimensions({ width: vw * z, height: vh * z }); p.fc.setZoom(z); p.fc.requestRenderAll(); }
}
/* Background raster.
   Base canvas: whole page, capped at BASE_PX so memory stays bounded however far you zoom in.
   Detail canvas (hd): when the cap makes the base softer than the screen needs, the visible part of the page
   is rendered again at full resolution on top of it — sharp text at 400–800 % without giant canvases. */
const BASE_PX = 6e6, HD_PX = 16e6;
const wantSc = () => S.zoom * dpr();
function baseSc(p) { const [vw, vh] = vdims(p); let sc = wantSc(); if (vw * vh * sc * sc > BASE_PX) sc = Math.sqrt(BASE_PX / (vw * vh)); return sc; }
async function renderBg(p, force) {
  if (!p.el) return;
  const key = S.zoom + ':' + rotOf(p) + ':' + (p.ver || 0);
  if (p.rendered === key && !force) { if (p.bgKey === key) renderHdSoon(p); return; }
  p.rendered = key;
  const [vw, vh] = vdims(p);
  const sc = baseSc(p);
  if (!p.src) { const c = p.bg; c.width = Math.ceil(vw * sc); c.height = Math.ceil(vh * sc); drawPaper(c.getContext('2d'), p, sc); p.bgKey = key; UI.thumbDirty(p); return; }
  const d = S.docs[p.src]; if (!d) return;
  p.task?.cancel();
  const release = await RQ.slot(p);
  try {
    if (p.rendered !== key || !p.el || !p.vis && p !== curPage()) { if (p.rendered === key) p.rendered = 0; return; }
    const pg = await d.pdf.getPage(p.idx + 1);
    if (p.rendered !== key) return;
    const vp = pg.getViewport({ scale: sc, rotation: rotOf(p) });
    const nc = document.createElement('canvas'); nc.className = 'bg'; nc.width = Math.ceil(vp.width); nc.height = Math.ceil(vp.height);
    const params = { canvasContext: nc.getContext('2d', { alpha: false }), viewport: vp, annotationMode: pdfjsLib.AnnotationMode.ENABLE, background: '#ffffff' };
    if (d.occ) params.optionalContentConfigPromise = Promise.resolve(d.occ);
    const task = p.task = pg.render(params);
    try { await task.promise; } finally { if (p.task === task) p.task = null; }
    if (p.rendered !== key || !p.el) { nc.width = nc.height = 0; return; }
    // swap the finished canvas in (no second full-size copy in memory)
    const old = p.bg; if (old?.parentNode === p.el) p.el.replaceChild(nc, old); else p.el.insertBefore(nc, p.el.firstChild?.nextSibling || null);
    p.bg = nc; if (old && old !== nc) old.width = old.height = 0;
    p.bgKey = key;
    UI.thumbDirty(p); if (S.tool === 'pdfobj') drawObjLayer(p);
  } catch (e) { if (e?.name !== 'RenderingCancelledException') { p.rendered = 0; if (!/Transport destroyed|destroyed/i.test(e?.message || '')) console.warn(e); } }
  finally { release(); }
  if (p.rendered === key) renderHdSoon(p);
}
/* ---------- high-resolution detail of the visible part (only when zoomed in past the base cap) ---------- */
function dropHd(p) { p.hdTask?.cancel?.(); p.hdTask = null; if (p.hd) { p.hd.width = p.hd.height = 0; p.hd.remove(); p.hd = null; } p.hdKey = null; }
let hdT = 0; const hdWant = new Set();
function renderHdSoon(p) { if (p) hdWant.add(p); clearTimeout(hdT); hdT = setTimeout(() => { const l = [...hdWant]; hdWant.clear(); l.forEach(renderHd); }, 140); }
function refreshHd() { for (const p of S.pages) if (p.vis) hdWant.add(p); renderHdSoon(); }
async function renderHd(p) {
  if (!p.el || !p.src || !p.vis || p.bgKey !== p.rendered || zBase != null) return;
  const sc = wantSc(); if (baseSc(p) >= sc * 0.98) { dropHd(p); return; }
  const V = $('#viewer'), vr = V.getBoundingClientRect(), r = p.el.getBoundingClientRect(), z = S.zoom;
  // visible part of the page (CSS px, page-relative) + a margin, clamped to the page
  const m = 200;
  let x0 = Math.max(0, vr.left - r.left - m), y0 = Math.max(0, vr.top - r.top - m), x1 = Math.min(r.width, vr.right - r.left + m), y1 = Math.min(r.height, vr.bottom - r.top + m);
  if (x1 <= x0 || y1 <= y0) { dropHd(p); return; }
  let k = sc / z; if ((x1 - x0) * (y1 - y0) * k * k > HD_PX) k = Math.sqrt(HD_PX / ((x1 - x0) * (y1 - y0)));
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
  const key = p.rendered + '|' + [x0, y0, x1, y1].join(',');
  if (p.hdKey === key) return;
  // already covered by the current detail canvas?
  if (p.hd && p.hdBox && p.hdBox.key === p.rendered && x0 >= p.hdBox.x0 && y0 >= p.hdBox.y0 && x1 <= p.hdBox.x1 && y1 <= p.hdBox.y1) return;
  p.hdKey = key; p.hdTask?.cancel?.();
  const d = S.docs[p.src]; if (!d) return;
  const release = await RQ.slot(p);
  try {
    if (p.hdKey !== key || !p.vis) return;
    const pg = await d.pdf.getPage(p.idx + 1); if (p.hdKey !== key) return;
    const vp = pg.getViewport({ scale: z * k, rotation: rotOf(p) });
    const c = document.createElement('canvas'); c.className = 'bg hd'; c.width = Math.ceil((x1 - x0) * k); c.height = Math.ceil((y1 - y0) * k);
    const prm = { canvasContext: c.getContext('2d', { alpha: false }), viewport: vp, transform: [1, 0, 0, 1, -x0 * k, -y0 * k], annotationMode: pdfjsLib.AnnotationMode.ENABLE, background: '#ffffff' };
    if (d.occ) prm.optionalContentConfigPromise = Promise.resolve(d.occ);
    const task = p.hdTask = pg.render(prm);
    try { await task.promise; } finally { if (p.hdTask === task) p.hdTask = null; }
    if (p.hdKey !== key || !p.el) { c.width = c.height = 0; return; }
    Object.assign(c.style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px', right: 'auto', bottom: 'auto' });
    const old = p.hd; if (old) old.replaceWith(c); else p.bg.after(c);
    if (old) old.width = old.height = 0;
    p.hd = c; p.hdBox = { key: p.rendered, x0, y0, x1, y1 };
  } catch (e) { if (e?.name !== 'RenderingCancelledException') { p.hdKey = null; console.warn(e); } }
  finally { release(); }
}
/* render queue: at most 2 rasterisations at once, nearest-to-view first. slot() resolves to a release function
   that must be called exactly once (it is, in a finally) — a lost release would freeze all page drawing. */
const RQ = { n: 0, q: [],
  slot(p) { return new Promise(res => { const mk = () => { let done = false; return () => { if (done) return; done = true; this.n = Math.max(0, this.n - 1); this.next(); }; }; if (this.n < 2) { this.n++; res(mk()); } else this.q.push({ p, go: () => res(mk()) }); }); },
  next() {
    if (!this.q.length || this.n >= 2) return;
    const V = $('#viewer'), vr = V.getBoundingClientRect(), mid = vr.top + vr.height / 2;
    const dist = j => { const el = j.p.el; if (!el || !el.isConnected) return -1; const r = el.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - mid); };
    this.q.sort((a, b) => dist(a) - dist(b));
    const j = this.q.shift(); this.n++; j.go();
  },
  flush() { const q = this.q; this.q = []; for (const j of q) { this.n++; j.go(); } } // stale waiters run, see they are stale, release
};
function rerenderDoc(docId) { for (const p of S.pages) if (!docId || p.src === docId) { p.ver = (p.ver || 0) + 1; p.rendered = 0; p.bgKey = null; dropHd(p); if (p.vis || p === curPage()) renderBg(p); UI.thumbDirty(p, true); } }

/* ---------- fabric per page ---------- */
function loadJSON(fc, json) {
  return new Promise(res => {
    S.mute++;
    fc.loadFromJSON(json || '{"objects":[]}', () => { fc.getObjects().forEach(applyState); sortLayers(fc); fc.renderAll(); S.mute--; res(); });
  });
}
function fcRetina(p) { const [vw, vh] = vdims(p); const z = S.zoom * dpr(); return vw * vh * z * z <= 8e6; }
function mkFabric(p, cv) {
  const fc = new fabric.Canvas(cv, { enableRetinaScaling: fcRetina(p), allowTouchScrolling: true, preserveObjectStacking: true, stopContextMenu: true, fireRightClick: true, targetFindTolerance: 4, perPixelTargetFind: false });
  fc.page = p; p.fc = fc;
  if (p.json) { p._ld = loadJSON(fc, p.json).then(() => { p._ld = null; }); }
  const ch = () => changed(p);
  fc.on('object:added', e => { const o = e.target; if (!o.uid) o.uid = nid('o'); if (!o.layer) o.layer = S.curLayer; applyState(o); ch(); });
  fc.on('object:modified', ch); fc.on('text:editing:exited', () => { setTimeout(() => { if (document.activeElement?.tagName === 'TEXTAREA' && !document.activeElement.closest('#modal')) document.activeElement.blur(); }, 0); }); fc.on('object:removed', ch); fc.on('text:changed', ch);
  fc.on('selection:created', e => onSel(p, e)); fc.on('selection:updated', e => onSel(p, e));
  fc.on('selection:cleared', () => { if (!S.mute) UI.props(); UI.layersSel(); });
  fc.on('mouse:down', e => Tools.down(p, e)); fc.on('mouse:move', e => Tools.move(p, e)); fc.on('mouse:up', e => Tools.up(p, e));
  fc.on('mouse:dblclick', e => { if (e.target && (e.target.type === 'group') && !e.target.lk) { } });
  fc.on('path:created', e => { const o = e.path; o.kind = Tools.penKind || 'pen'; o.layer = S.curLayer; o.uid = nid('o'); applyState(o); ch(); });
  fc.on('object:moving', e => snapGuides(fc, e.target));
  fc.on('object:scaling', e => { const o = e.target; if (o.type === 'textbox' && !o.kind?.startsWith('wm')) { /* keep textbox font, change width */ o.set({ width: Math.max(20, o.width * o.scaleX), scaleX: 1 }); } });
  inkBind(p);
  Tools.applyTo(p);
  return fc;
}
function onSel(p, e) {
  for (const q of S.pages) if (q !== p && q.fc && q.fc.getActiveObject()) { S.mute++; q.fc.discardActiveObject(); q.fc.requestRenderAll(); S.mute--; }
  setCur(S.pages.indexOf(p));
  UI.props(); UI.layersSel();
}
function snapGuides(fc, o) { // simple snapping to page center / edges
  const p = fc.page, [vw, vh] = vdims(p), t = 5 / S.zoom, b = o.getBoundingRect(true, true);
  const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  if (Math.abs(cx - vw / 2) < t) o.left += vw / 2 - cx;
  if (Math.abs(cy - vh / 2) < t) o.top += vh / 2 - cy;
  if (Math.abs(b.left) < t) o.left -= b.left;
  if (Math.abs(b.top) < t) o.top -= b.top;
  if (Math.abs(b.left + b.width - vw) < t) o.left += vw - b.left - b.width;
  if (Math.abs(b.top + b.height - vh) < t) o.top += vh - b.top - b.height;
}
const curPage = () => S.pages[S.cur];
const activeObj = () => { for (const p of S.pages) if (p.fc) { const o = p.fc.getActiveObject(); if (o) return [p, o]; } return [null, null]; };
function setCur(i, noScroll) {
  if (i < 0 || i >= S.pages.length) return;
  const prev = S.pages[S.cur]; prev?.el?.classList.remove('cur');
  S.cur = i; S.pages[i].el?.classList.add('cur'); if (S.pages[i].vis) ensureFc(S.pages[i]);
  updPageNav(); UI.thumbCur(); if (!noScroll) { } UI.layers();
}
function gotoPage(i) { if (i < 0 || i >= S.pages.length) return; setCur(i); S.pages[i].el.scrollIntoView({ block: 'start', behavior: 'instant' }); $('#viewer').scrollTop -= 14; }
function updPageNav() { $('#pNum').value = S.pages.length ? S.cur + 1 : 0; $('#pTot').textContent = S.pages.length; }

/* ---------- zoom ----------
   Two-phase: page boxes resize instantly (canvases stretch with CSS), sharp re-render follows when zooming stops. */
const ZMIN = 0.08, ZMAX = 8;
let zt = 0, zBase = null;
function zoomAt(z, cx, cy, mode) {
  const v = $('#viewer'); z = Math.min(ZMAX, Math.max(ZMIN, z)); if (!S.pages.length) return;
  const vr = v.getBoundingClientRect(); if (cx == null) { cx = vr.left + v.clientWidth / 2; cy = vr.top + v.clientHeight / 2; }
  // anchor: keep the document point under (cx,cy) fixed
  const p = S.pages.find(q => { const r = q.el.getBoundingClientRect(); return cy >= r.top - 10 && cy <= r.bottom + 10; }) || curPage();
  const r0 = p.el.getBoundingClientRect(); const fx = (cx - r0.left) / S.zoom, fy = (cy - r0.top) / S.zoom;
  if (zBase == null) zBase = S.zoom;
  S.zoom = z; S.zoomMode = mode || 'abs';
  for (const q of S.pages) { const [vw, vh] = vdims(q); q.el.style.width = vw * z + 'px'; q.el.style.height = vh * z + 'px'; const w = q.fc && q.el.querySelector('.canvas-container'); if (w) { w.style.transformOrigin = '0 0'; w.style.transform = `scale(${z / zBase})`; } if (q.hd) { q.hdTask?.cancel?.(); q.hd.style.display = 'none'; } }
  layoutCols();
  const r1 = p.el.getBoundingClientRect(); v.scrollLeft += r1.left + fx * z - cx; v.scrollTop += r1.top + fy * z - cy;
  zoomLabel(); $$('.titem').forEach(x => x.remove()); $$('canvas.objlay').forEach(c => { c.style.width = c.style.height = '100%'; });
  clearTimeout(zt); zt = setTimeout(zoomSettle, 160);
}
function zoomSettle() {
  zBase = null;
  for (const p of S.pages) {
    if (p.hd) dropHd(p);
    if (p.fc && p._retina !== fcRetina(p) && !p.fc.getActiveObject() && !p._ld) { evictFc(p); if (p.vis) ensureFc(p); }
    if (p.fc) sizePage(p);
    if (p.vis) renderBg(p);
  }
  Tools.textItems(); if (S.tool === 'pdfobj') refreshObjLayers();
}
/* pages per row: 1, 2 or 4. The page box is made exactly as wide as N pages so the flex row wraps after N. */
const COLGAP = 18;
function layoutCols() {
  const box = pagesEl(); if (!box) return; const n = Math.max(1, Math.min(S.cols || 1, S.pages.length || 1));
  const w = S.pages.length ? Math.max(...S.pages.map(q => vdims(q)[0])) * S.zoom : 0;
  box.style.width = w ? (n * w + (n - 1) * COLGAP + 44 + 1) + 'px' : ''; box.style.minWidth = '';
  box.style.maxWidth = w ? (n * w + (n - 1) * COLGAP + 44 + 1) + 'px' : '';
  box.style.marginInline = 'auto';
  $$('#cols button').forEach(b => b.classList.toggle('on', +b.dataset.c === (S.cols || 1)));
}
function setCols(n) {
  S.cols = n; try { localStorage.setItem('pdfm.cols', n); } catch (e) { }
  const keep = S.cur; S.zoomMode = 'fitw'; layoutCols(); fitZoom(); if (S.pages.length) gotoPage(keep);
}
function zoomLabel() {
  const zs = $('#zSel'); const mode = S.zoomMode; const val = mode && mode !== 'abs' ? mode : String(+S.zoom.toFixed(2));
  if (![...zs.options].some(o => o.value === val)) { zs.querySelector('.cust')?.remove(); const o = new Option(Math.round(S.zoom * 100) + '%', val); o.className = 'cust'; zs.add(o); }
  zs.value = val; const zr = $('#zRange'); if (zr && document.activeElement !== zr) zr.value = Math.log(S.zoom);
}
function setZoom(z, mode) { clearTimeout(zt); zoomAt(z, null, null, mode); clearTimeout(zt); zoomSettle(); }
function fitZoom() {
  const p = curPage(); if (!p) return; const v = $('#viewer'); const [vw, vh] = vdims(p);
  if (S.zoomMode === 'fitp') setZoom(Math.min((v.clientWidth - 50) / vw, (v.clientHeight - 50) / vh), 'fitp');
  else if (S.zoomMode === 'fitw') { const n = Math.max(1, Math.min(S.cols || 1, S.pages.length)); setZoom(Math.min(2.5, (v.clientWidth - 50 - (n - 1) * COLGAP) / n / Math.max(...S.pages.map(q => vdims(q)[0]))), 'fitw'); }
}

/* ---------- history ---------- */
const H = { stack: [], i: -1 };
let ctimer = 0;
function changed(p) { if (S.mute) return; p.dirty = true; S.dirty = true; clearTimeout(ctimer); ctimer = setTimeout(() => { commit(); }, 300); UI.thumbDirty(p); UI.layersSoon(); }
function serialize(p) { return JSON.stringify(p.fc.toJSON(PROPS)); }
function syncAll() { for (const p of S.pages) if (p.fc && p.dirty) { p.json = serialize(p); p.dirty = false; } }
function snap() { return { pages: S.pages.map(p => ({ id: p.id, src: p.src, idx: p.idx, baseRot: p.baseRot, rot: p.rot, w: p.w, h: p.h, view: p.view, paper: p.paper, json: p.json })), layers: JSON.stringify(S.layers), docs: Object.fromEntries(Object.values(S.docs).map(d => [d.id, d.bytes])) }; }
function commit() {
  clearTimeout(ctimer); syncAll();
  const s = snap(), top = H.stack[H.i];
  if (top && top.layers === s.layers && Object.keys(s.docs).every(k => top.docs?.[k] === s.docs[k]) && top.pages.length === s.pages.length && top.pages.every((q, i) => q.id === s.pages[i].id && q.rot === s.pages[i].rot && q.json === s.pages[i].json)) return;
  H.stack = H.stack.slice(0, H.i + 1); H.stack.push(s); if (H.stack.length > 80) H.stack.shift();
  const histBytes = () => { const seen = new Set(); let t = 0; for (const h of H.stack) for (const b of Object.values(h.docs || {})) if (b && !seen.has(b)) { seen.add(b); t += b.length; } return t; };
  while (H.stack.length > 2 && histBytes() > 400 * 1048576) H.stack.shift();
  H.i = H.stack.length - 1;
  if (H.stack.length > 1) S.dirty = true;
  UI.undoBtns();
}
async function restore(s) {
  for (const [id, b] of Object.entries(s.docs || {})) { const d = S.docs[id]; if (d && d.bytes !== b) await setDocBytes(d, b); }
  S.layers = JSON.parse(s.layers); if (!S.layers.find(l => l.id === S.curLayer)) S.curLayer = S.layers[0].id;
  const same = s.pages.length === S.pages.length && s.pages.every((q, i) => q.id === S.pages[i].id && q.rot === S.pages[i].rot && q.src === S.pages[i].src);
  if (same) {
    for (let i = 0; i < s.pages.length; i++) { const p = S.pages[i], q = s.pages[i]; if (p.json !== q.json) { p.json = q.json; p.dirty = false; if (p.fc) { p.fc.discardActiveObject(); await loadJSON(p.fc, p.json); } UI.thumbDirty(p); } }
    refreshAllStates();
  } else {
    for (const p of S.pages) if (p.fc) { p.fc.dispose(); p.fc = null; p.dirty = false; }
    S.pages = s.pages.map(q => ({ ...q })); buildPages();
  }
  UI.refresh();
}
async function undo() { if (S.pages.some(p => p.dirty)) commit(); if (H.i <= 0) return; H.i--; await restore(H.stack[H.i]); UI.undoBtns(); }
async function redo() { if (H.i >= H.stack.length - 1) return; H.i++; await restore(H.stack[H.i]); UI.undoBtns(); }

/* ---------- object helpers ---------- */
function addObj(p, o, select = true) {
  ensureFc(p);
  o.layer = o.layer || S.curLayer; o.uid = o.uid || nid('o');
  const L = layerOf(o.layer); if (L.locked || !L.visible) { o.layer = S.curLayer = S.layers.find(l => !l.locked && l.visible)?.id || ensureLayer('Qatlam ' + (S.layers.length + 1)).id; }
  p.fc.add(o); sortLayers(p.fc);
  if (select) { if (S.tool !== 'select') Tools.set('select'); p.fc.setActiveObject(o); }
  p.fc.requestRenderAll(); return o;
}
function pageCenter(p) { const [vw, vh] = vdims(p); const v = $('#viewer'); const r = p.el.getBoundingClientRect(), vr = v.getBoundingClientRect(); let cy = ((vr.top + vr.bottom) / 2 - r.top) / S.zoom; cy = Math.min(vh - 40, Math.max(40, cy)); return { x: vw / 2, y: cy }; }
function imgFromURL(url, opts = {}) { return new Promise((res, rej) => fabric.Image.fromURL(url, img => img ? res(img) : rej(new Error('rasm')), { crossOrigin: null, ...opts })); }
async function placeImage(p, url, kind = 'image', maxW = 0.5, at) {
  const img = await imgFromURL(url); const [vw, vh] = vdims(p);
  const s = Math.min(1, (vw * maxW) / img.width, (vh * 0.6) / img.height);
  const c = at || pageCenter(p);
  img.set({ kind, left: c.x - img.width * s / 2, top: c.y - img.height * s / 2, scaleX: s, scaleY: s });
  return addObj(p, img);
}
function fileToDataURL(f) { return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }); }
async function normImgURL(url) { // ensure png/jpeg dataURL
  if (/^data:image\/(png|jpe?g)/.test(url)) return url;
  const im = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = url; });
  const c = document.createElement('canvas'); c.width = im.naturalWidth || 600; c.height = im.naturalHeight || 600; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png');
}
function delSelected() {
  const [p, o] = activeObj(); if (!o || o.isEditing) return;
  const list = o.type === 'activeSelection' ? o.getObjects() : [o];
  p.fc.discardActiveObject();
  for (const x of list) { if (x.lk || layerOf(x.layer).locked) continue; p.fc.remove(x); if (x.link) p.fc.getObjects().filter(y => y.link === x.link && y.kind === 'whiteout').forEach(y => p.fc.remove(y)); }
  p.fc.requestRenderAll(); UI.props();
}
async function cloneObj(o) { return new Promise(r => o.clone(c => r(c), PROPS)); }
async function duplicate() {
  const [p, o] = activeObj(); if (!o) return;
  const c = await cloneObj(o); p.fc.discardActiveObject();
  c.set({ left: c.left + 14, top: c.top + 14, evented: true });
  if (c.type === 'activeSelection') { c.canvas = p.fc; c.forEachObject(x => { x.uid = nid('o'); p.fc.add(x); }); c.setCoords(); } else { c.uid = nid('o'); p.fc.add(c); }
  p.fc.setActiveObject(c); p.fc.requestRenderAll();
}
async function copySel() { const [p, o] = activeObj(); if (!o) return; S.clip = await cloneObj(o); toast('Nusxalandi'); }
async function pasteSel() {
  if (!S.clip) return; const p = curPage(); if (!p) return;
  const c = await cloneObj(S.clip); p.fc.discardActiveObject();
  c.set({ left: c.left + 10, top: c.top + 10, evented: true });
  if (c.type === 'activeSelection') { c.canvas = p.fc; c.forEachObject(x => { x.uid = nid('o'); p.fc.add(x); }); c.setCoords(); } else { c.uid = nid('o'); p.fc.add(c); }
  S.clip.left += 10; S.clip.top += 10;
  p.fc.setActiveObject(c); p.fc.requestRenderAll();
}
async function copyToAllPages() {
  const [p, o] = activeObj(); if (!o) return;
  busy('Nusxalanmoqda…'); const src = o.type === 'activeSelection' ? o.getObjects() : [o]; const m = o.type === 'activeSelection' ? o.calcTransformMatrix() : null;
  const items = await Promise.all(src.map(async x => { const c = await cloneObj(x); if (m) { const pt = fabric.util.transformPoint(new fabric.Point(c.left, c.top), m); const d = fabric.util.qrDecompose(fabric.util.multiplyTransformMatrices(m, c.calcOwnMatrix())); c.set({ left: pt.x, top: pt.y, angle: d.angle, scaleX: d.scaleX, scaleY: d.scaleY }); } return c.toObject(PROPS); }));
  for (const q of S.pages) { if (q === p) continue; await withPC(q, c => new Promise(res => fabric.util.enlivenObjects(items, objs => { S.mute++; objs.forEach(x => { x.uid = nid('o'); c.add(x); applyState(x); }); sortLayers(c); S.mute--; res(); }))); }
  busy(false);
  commit(); toast('Barcha sahifalarga nusxalandi');
}
function zorder(how) {
  const [p, o] = activeObj(); if (!o) return; const fc = p.fc;
  ({ front: () => fc.bringToFront(o), back: () => fc.sendToBack(o), up: () => fc.bringForward(o), down: () => fc.sendBackwards(o) })[how]();
  sortLayers(fc); changed(p);
}
function groupSel() { const [p, o] = activeObj(); if (!o || o.type !== 'activeSelection') return; const g = o.toGroup(); g.kind = 'group'; g.layer = S.curLayer; g.uid = nid('o'); p.fc.requestRenderAll(); changed(p); UI.props(); }
function ungroupSel() { const [p, o] = activeObj(); if (!o || o.type !== 'group') return; const sel = o.toActiveSelection(); sel.getObjects().forEach(x => { x.uid = x.uid || nid('o'); x.layer = x.layer || o.layer; }); p.fc.requestRenderAll(); changed(p); UI.props(); }

/* ---------- page ops ---------- */
async function rotatePages(idxs, d) {
  syncAll();
  for (const i of idxs) {
    const p = S.pages[i]; const [vw, vh] = vdims(p);
    p.rot = ((p.rot + d) % 360 + 360) % 360;
    if (p.json) { p._pending = { js: p.json, d, vw, vh }; await rotObjs(p); }
  }
  buildPages(); commit();
}
function rotObjs(p) {
  const pend = p._pending; if (!pend) return Promise.resolve(); delete p._pending;
  return new Promise(res => {
    const tmp = new fabric.StaticCanvas(null, { width: pend.vw, height: pend.vh });
    tmp.loadFromJSON(pend.js, () => {
      for (const o of tmp.getObjects()) {
        const c = o.getCenterPoint(); let n;
        if (pend.d === 90) n = new fabric.Point(pend.vh - c.y, c.x);
        else if (pend.d === -90 || pend.d === 270) n = new fabric.Point(c.y, pend.vw - c.x);
        else n = new fabric.Point(pend.vw - c.x, pend.vh - c.y);
        o.angle = ((o.angle || 0) + (pend.d === -90 ? 270 : pend.d)) % 360;
        o.setPositionByOrigin(n, 'center', 'center');
      }
      p.json = JSON.stringify(tmp.toJSON(PROPS)); tmp.dispose(); res();
    });
  });
}
function deletePages(idxs) {
  if (idxs.length >= S.pages.length) { toast('Hamma sahifani o\'chirib bo\'lmaydi', 1); return; }
  syncAll(); const set = new Set(idxs);
  S.pages = S.pages.filter((p, i) => { if (set.has(i)) { p.fc?.dispose(); p.fc = null; return false; } return true; });
  buildPages(); commit(); toast(`${idxs.length} ta sahifa o'chirildi`);
}
function duplicatePage(i) { syncAll(); const p = S.pages[i]; const q = { ...p, id: nid('p'), fc: null, el: null, rendered: 0, json: p.json }; S.pages.splice(i + 1, 0, q); buildPages(); commit(); }
function insertBlank(at, w, h) { syncAll(); const p = S.pages[Math.max(0, at - 1)]; w = w || (p ? vdims(p)[0] : 595.28); h = h || (p ? vdims(p)[1] : 841.89); S.pages.splice(at, 0, { id: nid('p'), src: null, idx: 0, baseRot: 0, rot: 0, w, h, json: null, paper: p?.paper && !p.src ? { ...p.paper } : undefined }); buildPages(); commit(); setCur(at); gotoPage(at); }
function movePage(from, to) { syncAll(); const [p] = S.pages.splice(from, 1); S.pages.splice(to > from ? to - 1 : to, 0, p); S.cur = S.pages.indexOf(p); buildPages(); commit(); }
function parseRange(str, n) { // "1-3,5,8-" → zero-based indexes
  const out = new Set(); str = (str || '').trim(); if (!str || /^(hammasi|all|\*)$/i.test(str)) { for (let i = 0; i < n; i++) out.add(i); return [...out]; }
  for (const part of str.split(/[,;\s]+/)) { if (!part) continue; const m = part.match(/^(\d*)\s*-\s*(\d*)$/); if (m) { const a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : n; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= n) out.add(i - 1); } else if (/^\d+$/.test(part) && +part >= 1 && +part <= n) out.add(+part - 1); }
  return [...out].sort((a, b) => a - b);
}

/* ---------- tools ---------- */
const Tools = {
  penKind: 'pen', drag: null,
  list: ['select', 'hand', 'text', 'edittext', 'highlight', 'pen', 'marker', 'rect', 'ellipse', 'line', 'arrow', 'whiteout', 'redact', 'note', 'check', 'cross', 'date'],
  hints: { select: 'Tanlash: obyektni bosing, Shift bilan bir nechtasini', hand: 'Qo\'l: sahifani sudrab suring', text: 'Matn: sahifaning istalgan joyini bosing', edittext: 'Mavjud matnni tahrirlash: belgilangan matn blokini bosing', highlight: 'Highlight: sichqoncha bilan sohani belgilang', pen: 'Qalam: erkin chizing', marker: 'Marker: shaffof qalam', rect: 'To\'rtburchak: sudrab chizing', ellipse: 'Ellips: sudrab chizing', line: 'Chiziq: sudrab chizing (Shift — to\'g\'ri burchak)', arrow: 'Strelka: sudrab chizing', whiteout: 'Oq bo\'yoq: yopiladigan sohani belgilang', redact: 'Maxfiylash: soha saqlashda butunlay o\'chiriladi', note: 'Izoh: bosib yopishqoq qog\'oz qo\'ying', check: 'Belgi ✓: bosing', cross: 'Belgi ✗: bosing', date: 'Sana: bosing', pdfobj: 'PDF obyektlari: matn, rasm, vektor, izohni bosing — tanlang, suring, o\'chiring. Bo\'sh joydan sudrang — soha bilan tanlash', ink: 'Qo\'lda yozish: qalam bosimini sezadi. S Pen tugmasi — o\'chirg\'ich', inkhl: 'Marker: matn ustidan yurgizing', eraser: 'O\'chirg\'ich: chizgilarni o\'chiradi' },
  set(t) {
    if (S.tool === 'edittext' && t !== 'edittext') this.clearTextItems();
    if (S.tool === 'pdfobj' && t !== 'pdfobj') clearObjLayers();
    S.tool = t; for (const p of S.pages) if (p.fc) this.applyTo(p);
    $$('.rb[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    $('#viewer').classList.toggle('hand', t === 'hand');
    $('#stTool').textContent = this.hints[t] || '';
    if (t === 'edittext') this.textItems();
    if (t === 'pdfobj') { refreshObjLayers(); }
    inkBar(); UI.props();
  },
  applyTo(p) {
    const fc = p.fc, t = S.tool;
    fc.isDrawingMode = t === 'pen' || t === 'marker';
    if (fc.isDrawingMode) {
      fc.freeDrawingBrush = new fabric.PencilBrush(fc);
      if (t === 'marker') { const c = new fabric.Color(S.def.hl); c.setAlpha(0.45); fc.freeDrawingBrush.color = c.toRgba(); fc.freeDrawingBrush.width = 14; this.penKind = 'marker'; }
      else { fc.freeDrawingBrush.color = S.def.stroke; fc.freeDrawingBrush.width = S.def.pen; this.penKind = 'pen'; }
      fc.freeDrawingBrush.decimate = 0.6;
    }
    fc.upperCanvasEl.style.touchAction = isInkTool(t) ? 'none' : t === 'select' ? 'manipulation' : 'none';
    fc.selection = t === 'select';
    fc.skipTargetFind = t !== 'select';
    fc.defaultCursor = t === 'select' ? 'default' : t === 'hand' ? 'grab' : t === 'text' ? 'text' : 'crosshair';
    if (t !== 'select') { fc.discardActiveObject(); }
    fc.getObjects().forEach(applyState); fc.requestRenderAll();
  },
  down(p, e) {
    setCur(S.pages.indexOf(p), true);
    const t = S.tool, fc = p.fc;
    if (t === 'select' || t === 'hand' || t === 'pen' || t === 'marker' || t === 'edittext' || t === 'pdfobj' || isInkTool(t)) return;
    const pt = fc.getPointer(e.e);
    if (t === 'text') { const o = new fabric.Textbox('Matn kiriting', { left: pt.x, top: pt.y - S.def.size * 0.6, width: 220, fontSize: S.def.size, fontFamily: FONTS[S.def.font], fill: S.def.color, kind: 'text', lineHeight: 1.16, splitByGrapheme: false }); addObj(p, o); o.enterEditing(); o.selectAll(); return; }
    if (t === 'note') { const o = new fabric.Textbox('Izoh…', { left: pt.x, top: pt.y, width: 170, fontSize: 12, fontFamily: 'LSans', fill: '#3a3000', backgroundColor: '#fff3a3', kind: 'note', padding: 6 }); addObj(p, o); o.enterEditing(); o.selectAll(); return; }
    if (t === 'date') { const d = new Date(); const s = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); const o = new fabric.Textbox(s, { left: pt.x, top: pt.y - 8, width: 90, fontSize: S.def.size, fontFamily: FONTS[S.def.font], fill: S.def.color, kind: 'text' }); addObj(p, o); return; }
    if (t === 'check' || t === 'cross') {
      const s = 14; const d = t === 'check' ? `M 0 ${s * .55} L ${s * .38} ${s} L ${s} 0` : `M 0 0 L ${s} ${s} M ${s} 0 L 0 ${s}`;
      const o = new fabric.Path(d, { left: pt.x - s / 2, top: pt.y - s / 2, stroke: t === 'check' ? '#118a3a' : '#c8281f', strokeWidth: 2.4, fill: '', strokeLineCap: 'round', strokeLineJoin: 'round', kind: 'mark' });
      addObj(p, o, false); fc.requestRenderAll(); return;
    }
    S.mute++;
    let o;
    const base = { left: pt.x, top: pt.y, width: 1, height: 1, strokeUniform: true };
    if (t === 'rect') o = new fabric.Rect({ ...base, fill: S.def.fill || 'rgba(0,0,0,0)', stroke: S.def.stroke, strokeWidth: S.def.sw, kind: 'rect' });
    else if (t === 'highlight') o = new fabric.Rect({ ...base, fill: S.def.hl, opacity: 0.45, strokeWidth: 0, kind: 'highlight', globalCompositeOperation: 'multiply' });
    else if (t === 'whiteout') o = new fabric.Rect({ ...base, fill: '#ffffff', strokeWidth: 0, kind: 'whiteout' });
    else if (t === 'redact') o = new fabric.Rect({ ...base, fill: '#000000', strokeWidth: 0, kind: 'redact' });
    else if (t === 'ellipse') o = new fabric.Ellipse({ left: pt.x, top: pt.y, rx: 1, ry: 1, fill: S.def.fill || 'rgba(0,0,0,0)', stroke: S.def.stroke, strokeWidth: S.def.sw, kind: 'ellipse', strokeUniform: true });
    else if (t === 'line' || t === 'arrow') o = new fabric.Line([pt.x, pt.y, pt.x, pt.y], { stroke: S.def.stroke, strokeWidth: S.def.sw, kind: t, strokeLineCap: 'round' });
    o.layer = S.curLayer; o.uid = nid('o');
    fc.add(o); applyState(o); S.mute--;
    this.drag = { p, o, x: pt.x, y: pt.y };
  },
  move(p, e) {
    const d = this.drag; if (!d || d.p !== p) return;
    const pt = p.fc.getPointer(e.e), o = d.o; let x = pt.x, y = pt.y;
    S.mute++;
    if (o.type === 'line') {
      if (e.e.shiftKey) { const dx = x - d.x, dy = y - d.y; if (Math.abs(dx) > Math.abs(dy) * 2) y = d.y; else if (Math.abs(dy) > Math.abs(dx) * 2) x = d.x; else { const m = Math.max(Math.abs(dx), Math.abs(dy)); x = d.x + Math.sign(dx) * m; y = d.y + Math.sign(dy) * m; } }
      o.set({ x2: x, y2: y });
    } else if (o.type === 'ellipse') {
      let w = Math.abs(x - d.x), h = Math.abs(y - d.y); if (e.e.shiftKey) w = h = Math.max(w, h);
      o.set({ left: Math.min(x, d.x), top: Math.min(y, d.y), rx: w / 2, ry: h / 2 });
    } else {
      let w = Math.abs(x - d.x), h = Math.abs(y - d.y); if (e.e.shiftKey && o.kind === 'rect') w = h = Math.max(w, h);
      o.set({ left: x < d.x ? d.x - w : d.x, top: y < d.y ? d.y - h : d.y, width: w, height: h });
    }
    o.setCoords(); p.fc.requestRenderAll(); S.mute--;
  },
  up(p, e) {
    const d = this.drag; if (!d || d.p !== p) return; this.drag = null;
    let o = d.o; const fc = p.fc;
    const b = o.getBoundingRect(true, true);
    S.mute++;
    if (b.width < 3 && b.height < 3) {
      if (o.type === 'line') o.set({ x2: d.x + 120, y2: d.y });
      else if (o.type === 'ellipse') o.set({ rx: 40, ry: 30 });
      else if (o.kind === 'highlight') o.set({ width: 120, height: 16 });
      else o.set({ width: 120, height: 70 });
    }
    if (o.kind === 'arrow') { // convert line → arrow path
      const x1 = o.x1, y1 = o.y1, x2 = o.x2, y2 = o.y2; fc.remove(o);
      const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(10, S.def.sw * 4.5);
      const h1 = [x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45)], h2 = [x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)];
      o = new fabric.Path(`M ${x1} ${y1} L ${x2} ${y2} M ${h1[0]} ${h1[1]} L ${x2} ${y2} L ${h2[0]} ${h2[1]}`, { stroke: S.def.stroke, strokeWidth: S.def.sw, fill: '', strokeLineCap: 'round', strokeLineJoin: 'round', kind: 'arrow', layer: S.curLayer, uid: nid('o') });
      fc.add(o); applyState(o);
    }
    o.setCoords(); sortLayers(fc); S.mute--;
    changed(p); commit(); UI.layers();
  },
  /* ----- edit existing text ----- */
  clearTextItems() { $$('.titem').forEach(x => x.remove()); },
  async textItems() {
    this.clearTextItems(); if (S.tool !== 'edittext') return;
    for (const p of S.pages) if (p.vis) await this.pageTextItems(p);
  },
  async pageTextItems(p) {
    if (S.tool !== 'edittext' || !p.src || !p.el || p.el.querySelector('.titem')) return;
    { const items = await lineItems(p); if (S.tool !== 'edittext' || !p.vis) return;
      for (const it of items) {
        if (it.done) continue;
        const d = document.createElement('div'); d.className = 'titem'; const z = S.zoom;
        Object.assign(d.style, { left: it.x * z + 'px', top: (it.y - it.fs * 0.95) * z + 'px', width: it.w * z + 'px', height: it.fs * 1.25 * z + 'px' });
        d.title = it.str; d.onclick = ev => { ev.stopPropagation(); replaceItem(p, it, null, true); d.remove(); };
        p.el.append(d);
      }
    }
  }
};

/* text extraction grouped into lines (view coords at scale 1) */
async function pageText(p) {
  const key = rotOf(p) + ':' + (p.ver || 0);
  if (p._txt && p._txtKey === key) return p._txt;
  const d = S.docs[p.src]; const pg = await d.pdf.getPage(p.idx + 1);
  const vp = pg.getViewport({ scale: 1, rotation: rotOf(p) });
  const tc = await pg.getTextContent();
  const items = [];
  for (const it of tc.items) {
    if (!it.str || !it.str.trim()) continue;
    const tx = pdfjsLib.Util.transform(vp.transform, it.transform);
    const fs = Math.hypot(tx[2], tx[3]); const ang = Math.atan2(tx[1], tx[0]);
    if (Math.abs(ang) > 0.02) continue;
    const st = tc.styles[it.fontName] || {};
    let fname = ''; try { fname = pg.commonObjs.has(it.fontName) ? (pg.commonObjs.get(it.fontName).name || '') : ''; } catch (e) { }
    items.push({ str: it.str, x: tx[4], y: tx[5], w: Math.max(it.width * Math.hypot(vp.transform[0], vp.transform[1]), fs * 0.3), fs, fam: st.fontFamily || 'sans-serif', fname });
  }
  items.sort((a, b) => (Math.abs(a.y - b.y) < a.fs * 0.3 ? a.x - b.x : a.y - b.y));
  p._txt = items; p._txtKey = key; return items;
}
async function lineItems(p) {
  const items = await pageText(p); const lines = [];
  for (const it of items) {
    const l = lines[lines.length - 1];
    if (l && Math.abs(l.y - it.y) < l.fs * 0.3 && it.x - (l.x + l.w) < l.fs * 0.8 && it.x - (l.x + l.w) > -l.fs * 0.5 && Math.abs(l.fs - it.fs) < l.fs * 0.2) {
      const gap = it.x - (l.x + l.w); l.str += (gap > l.fs * 0.12 && !l.str.endsWith(' ') && !it.str.startsWith(' ') ? ' ' : '') + it.str; l.w = it.x + it.w - l.x;
    } else lines.push({ ...it });
  }
  const done = p._done || (p._done = new Set());
  lines.forEach(l => l.done = done.has(Math.round(l.x) + ':' + Math.round(l.y)));
  return lines;
}
function sampleColors(p, x, y, w, h) { // returns {ink, paper} from rendered background
  try {
    const c = p.bg, sx = c.width / vdims(p)[0], ctx = c.getContext('2d', { willReadFrequently: true });
    const X = Math.max(0, Math.floor(x * sx)), Y = Math.max(0, Math.floor(y * sx)), W = Math.max(1, Math.min(c.width - X, Math.ceil(w * sx))), Hh = Math.max(1, Math.min(c.height - Y, Math.ceil(h * sx)));
    const d = ctx.getImageData(X, Y, W, Hh).data; let dark = [0, 0, 0], dl = 999, cnt = {};
    for (let i = 0; i < d.length; i += 4) { const l = d[i] + d[i + 1] + d[i + 2]; if (l < dl) { dl = l; dark = [d[i], d[i + 1], d[i + 2]]; } const k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); cnt[k] = (cnt[k] || 0) + 1; }
    let top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0].split(',').map(v => Math.min(255, (+v << 4) + 8));
    if (top.every(v => v >= 232)) top = [255, 255, 255];
    const hex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('');
    return { ink: dl > 600 ? '#111111' : hex(dark), paper: hex(top) };
  } catch (e) { return { ink: '#111111', paper: '#ffffff' }; }
}
function replaceItem(p, it, newStr, edit) {
  const fam = /mono|courier/i.test(it.fam + it.fname) ? 'LMono' : /serif|times|roman|georgia|cambria|garamond|book/i.test(it.fname) || it.fam === 'serif' ? 'LSerif' : 'LSans';
  const bold = /bold|black|heavy|semibold/i.test(it.fname), ital = /italic|oblique/i.test(it.fname);
  const top = it.y - it.fs * 0.95, hh = it.fs * 1.25;
  const col = sampleColors(p, it.x, top, it.w, hh);
  const link = nid('k');
  const wo = new fabric.Rect({ left: it.x - 1, top, width: it.w + 2, height: hh, fill: col.paper, strokeWidth: 0, kind: 'whiteout', link, lname: 'Yopish: ' + it.str.slice(0, 20) });
  const tb = new fabric.Textbox(newStr ?? it.str, { left: it.x, top: it.y - it.fs * 0.879, width: Math.max(it.w + it.fs * 2, 30), fontSize: it.fs, fontFamily: fam, fontWeight: bold ? 'bold' : 'normal', fontStyle: ital ? 'italic' : 'normal', fill: col.ink, kind: 'edit', link, srcText: it.str, lineHeight: 1.16 });
  S.mute++; addObj(p, wo, false); S.mute--;
  addObj(p, tb, !!edit);
  (p._done || (p._done = new Set())).add(Math.round(it.x) + ':' + Math.round(it.y));
  if (edit) { Tools.set('select'); p.fc.setActiveObject(tb); tb.enterEditing(); tb.selectAll(); p.fc.requestRenderAll(); toast('Matnni tahrirlang. Tugagach bo\'sh joyni bosing.'); }
  return tb;
}

/* ---------- existing (file) layers: pdf.js optional content ---------- */
function fileLayers() {
  const d = S.docs[S.base]; if (!d?.occ) return [];
  const out = []; try { for (const [id, g] of d.occ) out.push({ id, name: g.name || id, visible: g.visible }); } catch (e) {
    try { const gs = d.occ.getGroups() || {}; for (const id of Object.keys(gs)) out.push({ id, name: gs[id].name, visible: gs[id].visible }); } catch (e2) { }
  }
  return out;
}
function toggleFileLayer(id) { const d = S.docs[S.base]; const g = d.occ.getGroup(id); d.occ.setVisibility(id, !g.visible); rerenderDoc(S.base); UI.layers(); S.dirty = true; }
