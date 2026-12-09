'use strict';
/* ===== PDF Muharrir — handwriting: pressure pen (S Pen / Apple Pencil / Wacom), eraser, palm rejection, paper ===== */
const INK = {
  pen: 'fountain', size: 2.2, color: '#1a237e', hlColor: '#ffe500', hlSize: 14, penOnly: false, penSeen: false, eraser: 'stroke', eSize: 10,
  presets: {
    fountain: { name: 'Ruchka', thinning: 0.62, smoothing: 0.62, streamline: 0.42, mult: 1, taper: 0 },
    ball: { name: 'Sharikli', thinning: 0.12, smoothing: 0.55, streamline: 0.4, mult: 0.9, taper: 0 },
    brush: { name: 'Mo\'yqalam', thinning: 0.86, smoothing: 0.7, streamline: 0.35, mult: 2.2, taper: 18 },
    pencil: { name: 'Qalam', thinning: 0.35, smoothing: 0.4, streamline: 0.25, mult: 0.8, taper: 6, alpha: 0.82 }
  },
  colors: ['#111111', '#1a237e', '#1565c0', '#c62828', '#2e7d32', '#6a1b9a', '#ef6c00', '#00838f', '#ad1457', '#5d4037'],
  cur: null, touches: new Map(), pinch: null
};
try { Object.assign(INK, JSON.parse(localStorage.getItem('pdfm.ink') || '{}'), { cur: null, touches: new Map(), pinch: null, penSeen: false }); } catch (e) { }
const inkSave = () => { try { const { pen, size, color, hlColor, hlSize, penOnly, eraser, eSize } = INK; localStorage.setItem('pdfm.ink', JSON.stringify({ pen, size, color, hlColor, hlSize, penOnly, eraser, eSize })); } catch (e) { } };
const isInkTool = t => t === 'ink' || t === 'inkhl' || t === 'eraser';

function strokePath(pts) { // perfect-freehand outline → smooth SVG path
  if (pts.length < 2) return '';
  const avg = (a, b) => (a + b) / 2; let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)} Q`;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; d += ` ${a[0].toFixed(2)} ${a[1].toFixed(2)} ${avg(a[0], b[0]).toFixed(2)} ${avg(a[1], b[1]).toFixed(2)}`; }
  return d + ' Z';
}
function inkOpts(tool, simulate, last) {
  if (tool === 'inkhl') return { size: INK.hlSize, thinning: 0, smoothing: 0.5, streamline: 0.5, simulatePressure: false, last, start: { cap: false }, end: { cap: false } };
  const P = INK.presets[INK.pen] || INK.presets.fountain;
  return { size: INK.size * P.mult * 2, thinning: P.thinning, smoothing: P.smoothing, streamline: P.streamline, simulatePressure: simulate, last, start: { taper: P.taper, cap: true }, end: { taper: P.taper, cap: true } };
}
function inkBind(p) {
  const el = p.fc.upperCanvasEl;
  const pt = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / S.zoom, (e.clientY - r.top) / S.zoom]; };
  el.addEventListener('pointerdown', e => {
    if (!isInkTool(S.tool)) return;
    if (e.pointerType === 'pen' && !INK.penSeen) { INK.penSeen = true; if (!INK.penOnly) { INK.penOnly = true; inkSave(); inkBar(); toast('Qalam aniqlandi — barmoq endi faqat varaqlaydi (kaftni qo\'ysangiz ham chizmaydi)'); } }
    if (e.pointerType === 'touch' && INK.penOnly) { touchStart(e); return; }
    if (e.pointerType === 'touch' && INK.touches.size) { touchStart(e); return; }
    if (INK.cur) return;
    e.preventDefault(); e.stopImmediatePropagation(); el.setPointerCapture(e.pointerId); setCur(S.pages.indexOf(p), true);
    const eraser = S.tool === 'eraser' || (e.pointerType === 'pen' && (e.buttons & 32 || e.buttons & 2));
    INK.cur = { p, id: e.pointerId, pts: [], eraser, sim: e.pointerType !== 'pen' || !e.pressure || e.pressure === 0.5 && e.pointerType === 'mouse', type: e.pointerType, tool: eraser ? 'eraser' : S.tool };
    if (e.pointerType === 'touch') INK.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    inkAdd(e, pt);
  }, true);
  el.addEventListener('pointermove', e => {
    if (INK.touches.has(e.pointerId) && (!INK.cur || INK.cur.id !== e.pointerId)) { touchMove(e); return; }
    const c = INK.cur; if (!c || c.id !== e.pointerId || c.p !== p) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of (evs.length ? evs : [e])) inkAdd(ev, pt);
    inkPreview();
  }, true);
  const end = e => {
    if (INK.touches.has(e.pointerId) && (!INK.cur || INK.cur.id !== e.pointerId)) { touchEnd(e); return; }
    const c = INK.cur; if (!c || c.id !== e.pointerId) return; INK.cur = null; INK.touches.delete(e.pointerId);
    e.stopImmediatePropagation(); p.fc.clearContext(p.fc.contextTop);
    if (c.eraser) { if (c.hit) { commit(); UI.layersSoon(); } return; }
    inkFinish(c);
  };
  el.addEventListener('pointerup', end, true); el.addEventListener('pointercancel', e => { if (INK.cur?.id === e.pointerId) { INK.cur = null; p.fc.clearContext(p.fc.contextTop); } touchEnd(e); }, true);
}
function inkAdd(e, pt) {
  const c = INK.cur; const [x, y] = pt(e); const pr = c.sim ? 0.5 : Math.max(0.05, e.pressure || 0.5);
  if (c.eraser) { eraseAt(c, x, y); c.pts.push([x, y]); return; }
  const l = c.pts[c.pts.length - 1]; if (l && Math.hypot(l[0] - x, l[1] - y) < 0.25 / S.zoom) return;
  c.pts.push([x, y, pr]);
}
function inkPreview() {
  const c = INK.cur; if (!c) return; const fc = c.p.fc, ctx = fc.contextTop;
  fc.clearContext(ctx); ctx.save(); const v = fc.viewportTransform; ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
  if (c.eraser) { const l = c.pts[c.pts.length - 1]; if (l) { ctx.strokeStyle = '#c62828'; ctx.lineWidth = 1 / S.zoom; ctx.beginPath(); ctx.arc(l[0], l[1], INK.eSize / S.zoom, 0, 7); ctx.stroke(); } ctx.restore(); return; }
  const outline = PF.getStroke(c.pts, inkOpts(c.tool, c.sim, false));
  const path = new Path2D(strokePath(outline));
  if (c.tool === 'inkhl') { ctx.globalAlpha = 0.38; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.hlColor; }
  else { ctx.globalAlpha = (INK.presets[INK.pen]?.alpha) || 1; ctx.fillStyle = INK.color; }
  ctx.fill(path); ctx.restore();
}
function inkFinish(c) {
  if (!c.pts.length) return;
  if (c.pts.length === 1) c.pts.push([c.pts[0][0] + 0.01, c.pts[0][1] + 0.01, c.pts[0][2]]);
  const outline = PF.getStroke(c.pts, inkOpts(c.tool, c.sim, true)); const d = strokePath(outline); if (!d) return;
  const hl = c.tool === 'inkhl';
  const o = new fabric.Path(d, { fill: hl ? INK.hlColor : INK.color, strokeWidth: 0, opacity: hl ? 0.38 : (INK.presets[INK.pen]?.alpha || 1), globalCompositeOperation: hl ? 'multiply' : 'source-over', kind: hl ? 'marker' : 'ink', objectCaching: true });
  const p = c.p; o.layer = S.curLayer; o.uid = nid('o');
  const L = layerOf(o.layer); if (L.locked || !L.visible) { toast('Faol qatlam yashirin yoki qulflangan', 1); return; }
  p.fc.add(o); applyState(o); sortLayers(p.fc); p.fc.requestRenderAll();
  changed(p); clearTimeout(ctimer); ctimer = setTimeout(commit, 120);
}
/* --- eraser: whole-stroke erase with precise hit test --- */
const ERASABLE = new Set(['ink', 'pen', 'marker', 'highlight', 'line', 'arrow', 'mark', 'rect', 'ellipse']);
const hitCtx = document.createElement('canvas').getContext('2d');
function hitObj(o, x, y, r) {
  const b = o.getBoundingRect(true, true); if (x < b.left - r || x > b.left + b.width + r || y < b.top - r || y > b.top + b.height + r) return false;
  if (o.type !== 'path') return true;
  if (!o._p2d) o._p2d = new Path2D(o.path.map(c => c.join(' ')).join(' '));
  const inv = fabric.util.invertTransform(o.calcTransformMatrix()); const sc = Math.max(0.01, Math.hypot(o.scaleX, o.scaleY) / Math.SQRT2);
  for (const [ox, oy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, -r * .7], [r * .7, -r * .7], [-r * .7, r * .7]]) {
    const q = fabric.util.transformPoint(new fabric.Point(x + ox, y + oy), inv); const px = q.x + o.pathOffset.x, py = q.y + o.pathOffset.y;
    if (o.fill && o.fill !== '' && o.strokeWidth === 0 ? hitCtx.isPointInPath(o._p2d, px, py) : (hitCtx.lineWidth = (o.strokeWidth || 1) + 2 * r / sc, hitCtx.isPointInStroke(o._p2d, px, py))) return true;
  }
  return false;
}
function eraseAt(c, x, y) {
  const fc = c.p.fc; const r = INK.eSize / S.zoom;
  for (const o of fc.getObjects().slice()) { if (!ERASABLE.has(o.kind) || !o.visible || o.lk || layerOf(o.layer).locked) continue; if (INK.eraser === 'ink' && o.kind !== 'ink' && o.kind !== 'marker' && o.kind !== 'pen') continue; if (hitObj(o, x, y, r)) { S.mute++; fc.remove(o); S.mute--; c.hit = true; c.p.dirty = true; S.dirty = true; } }
  fc.requestRenderAll(); inkPreview(); UI.thumbDirty(c.p);
}
/* --- touch: one finger pans, two fingers pinch-zoom (palm-safe when penOnly) --- */
function touchStart(e) { e.preventDefault(); e.stopImmediatePropagation(); INK.touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { e.target.setPointerCapture(e.pointerId); } catch (x) { } if (INK.touches.size === 2) { const [a, b] = [...INK.touches.values()]; INK.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: S.zoom, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; } }
function touchMove(e) {
  e.preventDefault(); e.stopImmediatePropagation(); const t = INK.touches.get(e.pointerId); if (!t) return; const V = $('#viewer');
  const dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
  if (INK.touches.size >= 2 && INK.pinch) { const [a, b] = [...INK.touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const nz = Math.min(ZMAX, Math.max(ZMIN, INK.pinch.z * d / INK.pinch.d)); if (Math.abs(nz - S.zoom) / S.zoom > 0.01) zoomAt(nz, (a.x + b.x) / 2, (a.y + b.y) / 2); V.scrollLeft -= dx / 2; V.scrollTop -= dy / 2; }
  else { V.scrollLeft -= dx; V.scrollTop -= dy; }
}
function touchEnd(e) { INK.touches.delete(e.pointerId); if (INK.touches.size < 2) INK.pinch = null; }
let zTimer = 0;
function setZoomRaw(z) { zoomAt(z); }

/* --- floating ink bar (tablet friendly) --- */
function inkBar() {
  let b = $('#inkbar'); if (!b) { b = document.createElement('div'); b.id = 'inkbar'; document.body.append(b); bindInkBar(b); }
  b.hidden = !isInkTool(S.tool) || !S.pages.length; if (b.hidden) return;
  const t = S.tool; const P = INK.presets;
  b.innerHTML = `${Object.entries(P).map(([k, v]) => `<button class="ik${t === 'ink' && INK.pen === k ? ' on' : ''}" data-pen="${k}" title="${v.name}">${v.name}</button>`).join('')}
    <button class="ik${t === 'inkhl' ? ' on' : ''}" data-t="inkhl" title="Marker">Marker</button><button class="ik${t === 'eraser' ? ' on' : ''}" data-t="eraser" title="O'chirg'ich">O'chirg'ich</button>
    <span class="isep"></span>${(t === 'inkhl' ? ['#ffe500', '#7CFC00', '#00e5ff', '#ff6ec7', '#ffa94d'] : INK.colors).map(c => `<button class="idot${(t === 'inkhl' ? INK.hlColor : INK.color) === c ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}<input type="color" id="ikCol" value="${t === 'inkhl' ? INK.hlColor : INK.color}" title="Boshqa rang">
    <span class="isep"></span><label class="isz" title="Qalinlik"><input type="range" id="ikSz" min="${t === 'eraser' ? 4 : 0.5}" max="${t === 'eraser' ? 40 : t === 'inkhl' ? 40 : 14}" step="0.25" value="${t === 'eraser' ? INK.eSize : t === 'inkhl' ? INK.hlSize : INK.size}"><span id="ikSzV">${t === 'eraser' ? INK.eSize : t === 'inkhl' ? INK.hlSize : INK.size}</span></label>
    ${t === 'eraser' ? `<select id="ikEr"><option value="stroke" ${INK.eraser === 'stroke' ? 'selected' : ''}>Hamma chizgilar</option><option value="ink" ${INK.eraser === 'ink' ? 'selected' : ''}>Faqat qo'lyozma</option></select>` : ''}
    <span class="isep"></span><button class="ik${INK.penOnly ? ' on' : ''}" data-x="penonly" title="Faqat qalam bilan chizish: barmoq varaqlaydi va kattalashtiradi, kaft tegsa chizmaydi">✋ Faqat qalam</button>
    <button class="ik" data-x="undo" title="Bekor qilish">↶</button><button class="ik" data-x="redo" title="Qaytarish">↷</button><button class="ik" data-x="done" title="Tanlash rejimiga qaytish">Tayyor</button>`;
}
function bindInkBar(b) {
  b.addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.pen) { INK.pen = x.dataset.pen; Tools.set('ink'); }
    else if (x.dataset.t) Tools.set(x.dataset.t);
    else if (x.dataset.c) { if (S.tool === 'inkhl') INK.hlColor = x.dataset.c; else { INK.color = x.dataset.c; if (S.tool === 'eraser') Tools.set('ink'); } }
    else if (x.dataset.x === 'penonly') { INK.penOnly = !INK.penOnly; toast(INK.penOnly ? 'Faqat qalam: barmoq bilan varaqlang, ikki barmoq bilan kattalashtiring' : 'Barmoq bilan ham chizish yoqildi'); }
    else if (x.dataset.x === 'undo') undo(); else if (x.dataset.x === 'redo') redo(); else if (x.dataset.x === 'done') Tools.set('select');
    inkSave(); inkBar();
  });
  b.addEventListener('input', e => {
    if (e.target.id === 'ikSz') { const v = +e.target.value; if (S.tool === 'eraser') INK.eSize = v; else if (S.tool === 'inkhl') INK.hlSize = v; else INK.size = v; $('#ikSzV').textContent = v; }
    if (e.target.id === 'ikCol') { if (S.tool === 'inkhl') INK.hlColor = e.target.value; else INK.color = e.target.value; }
    if (e.target.id === 'ikEr') INK.eraser = e.target.value;
    inkSave();
  });
}

/* --- paper (notebook) --- */
const PAPERS = { blank: 'Toza', lined: 'Chiziqli', narrow: 'Ingichka chiziqli', grid: 'Katakli', dot: 'Nuqtali', cornell: 'Cornell (konspekt)', music: 'Nota' };
function paperLines(pp, w, h) { // returns [{x1,y1,x2,y2,dot?}] in view coords (pt)
  const L = []; const t = pp?.t || 'blank';
  if (t === 'lined' || t === 'narrow' || t === 'cornell') { const g = t === 'narrow' ? 18 : 24; const top = t === 'cornell' ? 90 : 72; for (let y = top; y < h - 30; y += g) L.push([t === 'cornell' ? 0 : 0, y, w, y]); if (t === 'cornell') { L.push([w * 0.28, top - 20, w * 0.28, h - 120, 1.2]); L.push([0, h - 120, w, h - 120, 1.2]); } else L.push([60, 0, 60, h, 1, 'm']); }
  if (t === 'grid') { const g = 14.17; for (let y = g; y < h; y += g) L.push([0, y, w, y]); for (let x = g; x < w; x += g) L.push([x, 0, x, h]); }
  if (t === 'dot') { const g = 14.17; for (let y = g; y < h; y += g) for (let x = g; x < w; x += g) L.push([x, y, x, y, 0, 'd']); }
  if (t === 'music') { for (let y = 70; y < h - 60; y += 62) for (let k = 0; k < 5; k++) L.push([40, y + k * 7, w - 40, y + k * 7]); }
  return L;
}
function drawPaper(ctx, p, sc) {
  const [w, h] = vdims(p); const pp = p.paper || {}; ctx.fillStyle = pp.c || '#ffffff'; ctx.fillRect(0, 0, w * sc, h * sc);
  const lc = pp.lc || (pp.c && /^#(2|1|0)/.test(pp.c) ? '#3b4a55' : '#b9cfe4');
  for (const [x1, y1, x2, y2, wd, sp] of paperLines(pp, w, h)) {
    if (sp === 'd') { ctx.fillStyle = lc; ctx.beginPath(); ctx.arc(x1 * sc, y1 * sc, 0.9 * sc, 0, 7); ctx.fill(); continue; }
    ctx.strokeStyle = sp === 'm' ? '#f2a1a1' : lc; ctx.lineWidth = (wd || 0.5) * sc; ctx.beginPath(); ctx.moveTo(x1 * sc, y1 * sc); ctx.lineTo(x2 * sc, y2 * sc); ctx.stroke();
  }
}
function drawPaperPdf(pg, p) {
  const [w, h] = vdims(p); const pp = p.paper; if (!pp || (!pp.c && pp.t === 'blank')) return;
  const col = c => { const s = new fabric.Color(c).getSource(); return PL.rgb(s[0] / 255, s[1] / 255, s[2] / 255); };
  if (pp.c && pp.c !== '#ffffff') pg.drawRectangle({ x: 0, y: 0, width: w, height: h, color: col(pp.c) });
  const lc = pp.lc || (pp.c && /^#(2|1|0)/.test(pp.c) ? '#3b4a55' : '#b9cfe4');
  for (const [x1, y1, x2, y2, wd, sp] of paperLines(pp, w, h)) {
    if (sp === 'd') { pg.drawCircle({ x: x1, y: h - y1, size: 0.9, color: col(lc) }); continue; }
    pg.drawLine({ start: { x: x1, y: h - y1 }, end: { x: x2, y: h - y2 }, thickness: wd || 0.5, color: col(sp === 'm' ? '#f2a1a1' : lc) });
  }
}
async function notebookDlg(addOnly) {
  const r = await dialog({
    title: addOnly ? 'Daftar sahifasi qo\'shish' : 'Yangi daftar', wide: 1, body: `<div class="papers">${Object.entries(PAPERS).map(([k, v], i) => `<button data-k="${k}" class="${k === 'lined' ? 'on' : ''}"><canvas width="90" height="120" data-p="${k}"></canvas><span>${v}</span></button>`).join('')}</div>
    <div class="row"><div class="fld"><label>Qog'oz rangi</label><select id="nbC"><option value="#ffffff">Oq</option><option value="#fbf6e9">Krem</option><option value="#eef6ee">Yashil-oq</option><option value="#1f2326">Qora (tungi)</option></select></div><div class="fld"><label>O'lcham</label><select id="nbS"><option value="595.28x841.89">A4</option><option value="419.53x595.28">A5</option><option value="612x792">Letter</option><option value="800x1280">Planshet (S Tab, vertikal)</option><option value="1280x800">Planshet (gorizontal)</option></select></div><div class="fld"><label>Sahifalar soni</label><input type="number" id="nbN" value="${addOnly ? 1 : 10}" min="1" max="500"></div></div>`,
    onOpen(b) { let sel = 'lined'; b.dataset.k = sel; const paint = () => $$('canvas[data-p]', b).forEach(c => { const x = c.getContext('2d'); const fake = { w: 595, h: 842, baseRot: 0, rot: 0, paper: { t: c.dataset.p, c: val('nbC') } }; x.setTransform(1, 0, 0, 1, 0, 0); drawPaper(x, fake, 90 / 595); }); paint(); $('#nbC').onchange = paint; b.querySelector('.papers').onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; b.dataset.k = x.dataset.k; $$('.papers button', b).forEach(y => y.classList.toggle('on', y === x)); }; },
    actions: [{ t: 'Bekor', v: null }, { t: addOnly ? 'Qo\'shish' : 'Yaratish', pri: 1, v: () => ({ t: $('#mBody').dataset.k, c: val('nbC'), s: val('nbS').split('x').map(Number), n: Math.min(500, +val('nbN') || 1) }) }]
  });
  if (!r) return;
  const mk = () => ({ id: nid('p'), src: null, idx: 0, baseRot: 0, rot: 0, w: r.s[0], h: r.s[1], json: null, paper: { t: r.t, c: r.c } });
  if (addOnly && S.pages.length) { syncAll(); const at = S.cur + 1; S.pages.splice(at, 0, ...Array.from({ length: r.n }, mk)); buildPages(); commit(); gotoPage(at); }
  else { if (!(await keepOrSave())) return; resetDoc(); S.name = 'daftar'; S.pages = Array.from({ length: r.n }, mk); await afterOpen(); Tools.set('ink'); }
}
