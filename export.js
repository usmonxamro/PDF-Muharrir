'use strict';
/* ===== PDF Muharrir — export: pdf-lib writer, OCG layers, content stripping, zip, images ===== */
const PL = PDFLib;
const fontCache = {};
async function fontBytes(fam, bold, ital) {
  const base = { LSans: 'LiberationSans', LSerif: 'LiberationSerif', LMono: 'LiberationMono' }[fam] || 'LiberationSans';
  const v = bold && ital ? 'BoldItalic' : bold ? 'Bold' : ital ? 'Italic' : 'Regular';
  const f = `ttf/${base}-${v}.ttf`;
  if (!fontCache[f]) fontCache[f] = fetch(f).then(r => r.arrayBuffer());
  return fontCache[f];
}
const u8ToLatin1 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return s; };
const latin1ToU8 = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
const dataURLtoU8 = url => { const b = atob(url.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function colorOf(c) {
  if (!c || c === 'transparent') return null;
  const s = new fabric.Color(c).getSource(); if (!s) return null;
  return { rgb: PL.rgb(s[0] / 255, s[1] / 255, s[2] / 255), a: s[3] == null ? 1 : s[3] };
}
function staticFromJSON(json, w, h) { return new Promise(r => { const c = new fabric.StaticCanvas(null, { width: w, height: h, enableRetinaScaling: false }); c.loadFromJSON(json, () => r(c)); }); }

/* map view coords (scale 1, y down) → PDF user space for rotation R */
function mapper(cb, R) {
  const { x: x0, y: y0, width: W, height: Hh } = cb;
  return (x, y) => R === 90 ? [x0 + y, y0 + x] : R === 180 ? [x0 + W - x, y0 + y] : R === 270 ? [x0 + W - y, y0 + Hh - x] : [x0 + x, y0 + Hh - y];
}

async function rasterPage(p, scale = 2, withObjs = true, type = 'image/jpeg', q = 0.9) {
  const [vw, vh] = vdims(p);
  const c = document.createElement('canvas'); c.width = Math.round(vw * scale); c.height = Math.round(vh * scale);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  if (p.src) {
    const d = S.docs[p.src]; const pg = await d.pdf.getPage(p.idx + 1);
    const vp = pg.getViewport({ scale, rotation: rotOf(p) });
    const prm = { canvasContext: ctx, viewport: vp, annotationMode: pdfjsLib.AnnotationMode.ENABLE }; if (d.occ) prm.optionalContentConfigPromise = Promise.resolve(d.occ);
    await pg.render(prm).promise;
  } else if (p.paper) drawPaper(ctx, p, scale);
  if (withObjs && (p.fc || p.json)) {
    const json = p.fc ? serialize(p) : p.json;
    const sc = await staticFromJSON(json, vw, vh);
    sc.getObjects().forEach(o => { o.visible = !o.hid && layerOf(o.layer).visible; });
    sc.setDimensions({ width: c.width, height: c.height }); sc.setZoom(scale); sc.renderAll();
    ctx.drawImage(sc.lowerCanvasEl, 0, 0); sc.dispose();
  }
  return { url: c.toDataURL(type, q), w: vw, h: vh, canvas: c };
}

/* ---------- content stream marked-content stripper ---------- */
function stripMarked(s, shouldRemove) {
  const n = s.length; let i = 0; const ops = []; const stack = []; const cuts = []; const opd = [];
  const WS = ' \n\r\t\f\0', DL = '()<>[]{}/%';
  const skipStr = j => { let d = 1; j++; while (j < n && d) { const c = s[j]; if (c === '\\') { j += 2; continue; } if (c === '(') d++; else if (c === ')') d--; j++; } return j; };
  while (i < n) {
    const c = s[i];
    if (WS.includes(c)) { i++; continue; }
    if (c === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
    const st = i;
    if (c === '(') { i = skipStr(i); opd.push({ st, t: s.slice(st, i) }); continue; }
    if (c === '<' && s[i + 1] === '<') { let d = 0; while (i < n) { if (s[i] === '(') { i = skipStr(i); continue; } if (s[i] === '<' && s[i + 1] === '<') { d++; i += 2; continue; } if (s[i] === '>' && s[i + 1] === '>') { d--; i += 2; if (!d) break; continue; } i++; } opd.push({ st, t: s.slice(st, i) }); continue; }
    if (c === '<') { const e = s.indexOf('>', i); i = e < 0 ? n : e + 1; opd.push({ st, t: s.slice(st, i) }); continue; }
    if ('[]{}'.includes(c)) { i++; opd.push({ st, t: c }); continue; }
    if (c === '/') { i++; while (i < n && !WS.includes(s[i]) && !DL.includes(s[i])) i++; opd.push({ st, t: s.slice(st, i) }); continue; }
    while (i < n && !WS.includes(s[i]) && !DL.includes(s[i])) i++;
    if (i === st) { i++; continue; }
    const tok = s.slice(st, i);
    if (/^[+\-.\d]/.test(tok) || tok === 'true' || tok === 'false' || tok === 'null') { opd.push({ st, t: tok }); continue; }
    const start = opd.length ? opd[0].st : st;
    if (tok === 'BI') { const re = /\sEI(?=[\s]|$)/g; re.lastIndex = i; const r = re.exec(s); i = r ? r.index + r[0].length : n; }
    else if (tok === 'BDC' || tok === 'BMC') { stack.push({ start, rm: tok === 'BDC' && shouldRemove(opd[0]?.t || '', opd[1]?.t || '') }); }
    else if (tok === 'EMC') { const e = stack.pop(); if (e && e.rm && !stack.some(x => x.rm)) cuts.push([e.start, i]); }
    opd.length = 0;
  }
  if (!cuts.length) return null;
  let out = '', last = 0; for (const [a, b] of cuts) { out += s.slice(last, a) + '\n'; last = b; }
  return { s: out + s.slice(last), n: cuts.length };
}
function pageContent(doc, pg) {
  const C = pg.node.Contents(); if (!C) return '';
  const arr = C instanceof PL.PDFArray ? C.asArray().map(r => doc.context.lookup(r)) : [C];
  let s = '';
  for (const st of arr) { if (!st) continue; let u; if (st instanceof PL.PDFRawStream) u = PL.decodePDFRawStream(st).decode(); else if (st.getContents) u = st.getContents(); else continue; s += u8ToLatin1(u) + '\n'; }
  return s;
}
function setPageContent(doc, pg, s) { const ref = doc.context.register(doc.context.flateStream(latin1ToU8(s))); pg.node.set(PL.PDFName.of('Contents'), ref); }
function propsDict(doc, pg) { try { const R = pg.node.Resources(); return R && R.lookupMaybe(PL.PDFName.of('Properties'), PL.PDFDict); } catch (e) { return null; } }

/* remove watermarks (Artifact/Watermark marked content + Watermark annotations) or file layers by OCG id */
async function stripDoc(docId, mode, ocgIds = []) {
  const d = S.docs[docId]; let doc;
  try { doc = await PL.PDFDocument.load(d.bytes, { ignoreEncryption: true, updateMetadata: false }); } catch (e) { toast('Faylni o\'qib bo\'lmadi', 1); return 0; }
  if (doc.isEncrypted) { toast('Shifrlangan PDFda bu amal ishlamaydi', 1); return 0; }
  const refStr = id => { const m = /^(\d+)R(\d*)$/.exec(id); return m ? `${m[1]} ${m[2] || 0} R` : id; };
  const kill = new Set(ocgIds.map(refStr)); let total = 0;
  for (const pg of doc.getPages()) {
    const props = propsDict(doc, pg);
    const lookupProp = name => { if (!props) return null; const v = props.get(PL.PDFName.of(name.slice(1))); return v; };
    const pred = (tag, pr) => {
      if (mode === 'wm') {
        if (tag !== '/Artifact') return false;
        if (pr.startsWith('<<')) return /\/Watermark\b/.test(pr);
        const v = lookupProp(pr); const dd = v instanceof PL.PDFRef ? doc.context.lookup(v) : v; return !!dd && /\/Watermark\b/.test(String(dd));
      }
      if (tag !== '/OC' || !pr.startsWith('/')) return false;
      const v = lookupProp(pr); return v instanceof PL.PDFRef && kill.has(v.toString());
    };
    const s = pageContent(doc, pg); const r = s && stripMarked(s, pred);
    if (r) { setPageContent(doc, pg, r.s); total += r.n; }
    if (mode === 'wm') { // watermark annotations
      const A = pg.node.Annots();
      if (A) { const keep = A.asArray().filter(ref => { const a = doc.context.lookup(ref); const st = a?.get?.(PL.PDFName.of('Subtype')); const wm = st && st.toString() === '/Watermark'; if (wm) total++; return !wm; }); pg.node.set(PL.PDFName.of('Annots'), doc.context.obj(keep)); }
    }
  }
  if (mode === 'ocg' && kill.size) { // drop from OCProperties
    const ocp = doc.catalog.lookupMaybe(PL.PDFName.of('OCProperties'), PL.PDFDict);
    if (ocp) {
      const filt = arr => arr && arr.asArray().forEach((r, i, a) => { });
      const clean = arr => { if (!(arr instanceof PL.PDFArray)) return; for (let i = arr.size() - 1; i >= 0; i--) { const v = arr.get(i); if (v instanceof PL.PDFRef && kill.has(v.toString())) arr.remove(i); else if (v instanceof PL.PDFArray) clean(v); } };
      clean(ocp.lookupMaybe(PL.PDFName.of('OCGs'), PL.PDFArray));
      const D = ocp.lookupMaybe(PL.PDFName.of('D'), PL.PDFDict);
      if (D) ['Order', 'ON', 'OFF', 'Locked'].forEach(k => clean(D.lookupMaybe(PL.PDFName.of(k), PL.PDFArray)));
      filt();
    }
  }
  if (!total && mode === 'wm') return 0;
  await setDocBytes(d, await doc.save({ useObjectStreams: false }));
  return total || kill.size;
}

/* ---------- main export ---------- */
async function buildPdf(opts = {}) {
  syncAll();
  const sel = opts.pages || S.pages.map((_, i) => i);
  const libs = {};
  const lib = async id => { if (!libs[id]) { libs[id] = await PL.PDFDocument.load(S.docs[id].bytes, { ignoreEncryption: true, updateMetadata: false }); } return libs[id]; };
  let out, reuse = false;
  const baseUsed = S.base && sel.some(i => S.pages[i].src === S.base);
  if (baseUsed && !opts.fresh) {
    const b = await lib(S.base);
    const hasForm = !!b.catalog.get(PL.PDFName.of('AcroForm')), hasOC = !!b.catalog.get(PL.PDFName.of('OCProperties'));
    reuse = (hasForm || hasOC) && !b.isEncrypted;
  }
  if (reuse) {
    out = await lib(S.base); const orig = out.getPages(); const used = new Set(); const seq = [];
    for (const i of sel) {
      const p = S.pages[i]; let pg = null;
      if (p.src === S.base) { if (!used.has(p.idx)) { used.add(p.idx); pg = orig[p.idx]; } else[pg] = await out.copyPages(out, [p.idx]); }
      else if (p.src) { const sd = await lib(p.src); if (!sd.isEncrypted) [pg] = await out.copyPages(sd, [p.idx]); }
      seq.push(pg);
    }
    for (let k = out.getPageCount() - 1; k >= 0; k--) out.removePage(k);
    for (let k = 0; k < seq.length; k++) { const p = S.pages[sel[k]]; if (seq[k]) out.addPage(seq[k]); else out.addPage([p.w, p.h]); seq[k] = seq[k] || 'blank'; }
  } else {
    out = await PL.PDFDocument.create();
    for (const i of sel) {
      const p = S.pages[i];
      if (p.src) { const sd = await lib(p.src); if (sd.isEncrypted) out.addPage([p.w, p.h]).__raster = true; else { const [pg] = await out.copyPages(sd, [p.idx]); out.addPage(pg); } }
      else out.addPage([p.w, p.h]);
    }
  }
  out.registerFontkit(fontkit);
  const fonts = {}; const getFont = async (fam, b, it) => { const k = fam + b + it; if (!fonts[k]) fonts[k] = await out.embedFont(await fontBytes(fam, b, it), { subset: true }); return fonts[k]; };
  const imgs = new Map(); const getImg = async url => { if (!imgs.has(url)) { const u = await normImgURL(url); imgs.set(url, /^data:image\/png/.test(u) ? await out.embedPng(dataURLtoU8(u)) : await out.embedJpg(dataURLtoU8(u))); } return imgs.get(url); };

  // OCG setup for user layers
  const useOCG = S.ocgExport && opts.ocg !== false;
  const ocgRef = {};
  const usedLayers = new Set();
  const allObjs = [];
  for (const i of sel) { const p = S.pages[i]; const js = p.json ? JSON.parse(p.json) : { objects: [] }; for (const o of js.objects || []) usedLayers.add(o.layer || 'L1'); }
  if (useOCG && usedLayers.size) {
    for (const L of S.layers) if (usedLayers.has(L.id)) ocgRef[L.id] = out.context.register(out.context.obj({ Type: 'OCG', Name: PL.PDFHexString.fromText(L.name) }));
  }

  for (let k = 0; k < sel.length; k++) {
    const p = S.pages[sel[k]]; const pg = out.getPage(k); const R = rotOf(p);
    const raster = pg.__raster || (opts.rasterRedact !== false && p.json && /"kind":"redact"/.test(p.json)) || opts.rasterAll;
    if (raster) { // flatten whole page to image (true redaction / encrypted source / strong compression)
      const r = await rasterPage(p, opts.rasterScale || 2, true, 'image/jpeg', opts.jpegQ || 0.9);
      const [vw, vh] = vdims(p);
      const npg = out.insertPage(k, [vw, vh]); out.removePage(k + 1);
      const im = await out.embedJpg(dataURLtoU8(r.url)); npg.drawImage(im, { x: 0, y: 0, width: vw, height: vh });
      continue;
    }
    if (p.src) pg.setRotation(PL.degrees(R)); else if (p.paper) drawPaperPdf(pg, p);
    if (!p.json) continue;
    const [vw, vh] = vdims(p);
    const sc = await staticFromJSON(p.json, vw, vh);
    const cb = pg.getCropBox(); const map = mapper(cb, p.src ? R : 0);
    const Rr = p.src ? R : 0;
    let curOC = null, ocN = 0;
    const props = () => { const { Resources } = pg.node.normalizedEntries(); let P = Resources.lookupMaybe(PL.PDFName.of('Properties'), PL.PDFDict); if (!P) { P = out.context.obj({}); Resources.set(PL.PDFName.of('Properties'), P); } return P; };
    const openOC = lid => { if (!useOCG || !ocgRef[lid]) return; if (curOC === lid) return; closeOC(); const key = 'MCU' + (ocN++); props().set(PL.PDFName.of(key), ocgRef[lid]); pg.pushOperators(PL.PDFOperator.of('BDC', [PL.PDFName.of('OC'), PL.PDFName.of(key)])); curOC = lid; };
    const closeOC = () => { if (curOC) { pg.pushOperators(PL.PDFOperator.of('EMC')); curOC = null; } };
    const objs = sc.getObjects();
    const under = objs.filter(o => layerOf(o.layer).under), over = objs.filter(o => !layerOf(o.layer).under);
    for (const pass of [under, over]) {
      for (const o of pass) {
        const L = layerOf(o.layer);
        if (o.hid) continue; if (!L.visible && !useOCG) continue; if (L.noprint) continue;
        openOC(o.layer);
        await drawObj(pg, o, map, Rr, getFont, getImg);
      }
      closeOC();
      if (pass === under && under.length) { // move drawn content behind original page content
        try { const ref = pg.contentStreamRef; const C = pg.node.Contents(); if (ref && C instanceof PL.PDFArray) { const idx = C.indexOf(ref); if (idx > 0) { C.remove(idx); C.insert(0, ref); } pg.contentStream = undefined; pg.contentStreamRef = undefined; } } catch (e) { console.warn(e); }
      }
    }
    sc.dispose();
  }

  // OCProperties
  const cat = out.catalog; const fl = fileLayers();
  if ((useOCG && Object.keys(ocgRef).length) || (reuse && fl.length)) {
    let ocp = cat.lookupMaybe(PL.PDFName.of('OCProperties'), PL.PDFDict);
    if (!ocp) { ocp = out.context.obj({ OCGs: [], D: { Order: [], OFF: [] } }); cat.set(PL.PDFName.of('OCProperties'), ocp); }
    let OCGs = ocp.lookupMaybe(PL.PDFName.of('OCGs'), PL.PDFArray); if (!OCGs) { OCGs = out.context.obj([]); ocp.set(PL.PDFName.of('OCGs'), OCGs); }
    let D = ocp.lookupMaybe(PL.PDFName.of('D'), PL.PDFDict); if (!D) { D = out.context.obj({}); ocp.set(PL.PDFName.of('D'), D); }
    let Order = D.lookupMaybe(PL.PDFName.of('Order'), PL.PDFArray); if (!Order) { Order = out.context.obj([]); D.set(PL.PDFName.of('Order'), Order); }
    const OFF = out.context.obj([]);
    if (reuse) for (const l of fl) { const m = /^(\d+)R(\d*)$/.exec(l.id); if (m && !l.visible) OFF.push(PL.PDFRef.of(+m[1], +(m[2] || 0))); }
    for (const L of S.layers) { const r = ocgRef[L.id]; if (!r) continue; OCGs.push(r); Order.push(r); if (!L.visible) OFF.push(r); }
    D.set(PL.PDFName.of('OFF'), OFF); D.delete(PL.PDFName.of('ON'));
    if (!D.get(PL.PDFName.of('Name'))) D.set(PL.PDFName.of('Name'), PL.PDFHexString.fromText('Qatlamlar'));
    if (Object.keys(ocgRef).length) cat.set(PL.PDFName.of('PageMode'), PL.PDFName.of('UseOC'));
  }

  // forms
  if (reuse && (Object.keys(S.formVals).length || S.flatten)) {
    try {
      const form = out.getForm();
      for (const [name, v] of Object.entries(S.formVals)) {
        const f = form.getFieldMaybe(name); if (!f) continue;
        try {
          if (f instanceof PL.PDFTextField) f.setText(String(v));
          else if (f instanceof PL.PDFCheckBox) v ? f.check() : f.uncheck();
          else if (f instanceof PL.PDFDropdown || f instanceof PL.PDFOptionList) { if (v) f.select(v); }
          else if (f instanceof PL.PDFRadioGroup) { if (v) f.select(v); }
        } catch (e) { console.warn('field', name, e); }
      }
      const helv = await getFont('LSans', false, false);
      try { form.updateFieldAppearances(helv); } catch (e) { }
      if (S.flatten) form.flatten();
    } catch (e) { console.warn(e); toast('Formani yozishda muammo: ' + e.message, 1); }
  }
  const m = S.meta;
  out.setTitle(m.title || S.name || 'Hujjat'); if (m.author) out.setAuthor(m.author); if (m.subject) out.setSubject(m.subject);
  if (m.keywords) out.setKeywords(m.keywords.split(/[,;]\s*/)); out.setProducer('PDF Muharrir'); out.setCreator('PDF Muharrir'); out.setModificationDate(new Date());
  return out.save({ useObjectStreams: opts.objStreams !== false });
}

async function drawObj(pg, o, map, R, getFont, getImg) {
  const isText = o.type === 'textbox' || o.type === 'i-text' || o.type === 'text';
  const plain = !o.flipX && !o.flipY && !o.skewX && !o.skewY && !o.shadow;
  const m = o.calcTransformMatrix(); const T = (x, y) => fabric.util.transformPoint(new fabric.Point(x, y), m);
  if (isText && plain && !Object.keys(o.styles || {}).length) {
    const bold = /bold|[6-9]00/.test(String(o.fontWeight)), ital = o.fontStyle === 'italic';
    const font = await getFont(o.fontFamily, bold, ital);
    const col = colorOf(o.fill) || { rgb: PL.rgb(0, 0, 0), a: 1 };
    const sx = o.scaleX, sy = o.scaleY, rot = PL.degrees(R - (o.angle || 0));
    if (o.backgroundColor) { const bc = colorOf(o.backgroundColor); const pd = o.padding || 0; if (bc) { const [x, y] = map(...pt(T(-o.width / 2 - pd, o.height / 2 + pd))); pg.drawRectangle({ x, y, width: (o.width + 2 * pd) * sx, height: (o.height + 2 * pd) * sy, color: bc.rgb, opacity: bc.a * o.opacity, rotate: rot }); } }
    let cum = 0; const lines = o.textLines || String(o.text).split('\n');
    for (let i = 0; i < lines.length; i++) {
      const h = o.getHeightOfLine(i); const base = cum + (h / o.lineHeight) * (1 - o._fontSizeFraction); cum += h;
      const line = lines[i]; if (!line.length) continue;
      const lx = o._getLineLeftOffset ? o._getLineLeftOffset(i) : 0;
      const P = T(lx - o.width / 2, base - o.height / 2); const [x, y] = map(P.x, P.y);
      const size = o.fontSize * sy;
      let txt = line; try { font.encodeText(txt); } catch (e) { txt = [...line].filter(ch => { try { font.encodeText(ch); return true; } catch (e2) { return false; } }).join(''); }
      pg.drawText(txt, { x, y, size, font, color: col.rgb, opacity: col.a * o.opacity, rotate: rot });
      if (o.underline || o.linethrough) {
        const lw = o.getLineWidth(i); const thick = Math.max(0.5, size / 15);
        const dy = o.underline ? o.fontSize * 0.12 : -o.fontSize * 0.28;
        const a = T(lx - o.width / 2, base - o.height / 2 + dy), b = T(lx - o.width / 2 + lw, base - o.height / 2 + dy);
        const [ax, ay] = map(a.x, a.y), [bx, by] = map(b.x, b.y);
        pg.drawLine({ start: { x: ax, y: ay }, end: { x: bx, y: by }, thickness: thick, color: col.rgb, opacity: col.a * o.opacity });
      }
    }
    return;
  }
  if (o.type === 'rect' && plain && !o.rx) {
    const f = colorOf(o.fill), s = o.strokeWidth ? colorOf(o.stroke) : null;
    const [x, y] = map(...pt(T(-o.width / 2, o.height / 2)));
    const opt = { x, y, width: o.width * o.scaleX, height: o.height * o.scaleY, rotate: PL.degrees(R - (o.angle || 0)) };
    if (f && f.a > 0) { opt.color = f.rgb; opt.opacity = f.a * o.opacity; }
    if (s && s.a > 0) { opt.borderColor = s.rgb; opt.borderWidth = o.strokeWidth * (o.strokeUniform ? 1 : (o.scaleX + o.scaleY) / 2); opt.borderOpacity = s.a * o.opacity; }
    if (o.globalCompositeOperation === 'multiply') opt.blendMode = PL.BlendMode.Multiply;
    if (opt.color || opt.borderColor) pg.drawRectangle(opt);
    return;
  }
  if (o.type === 'image' && plain && !(o.filters || []).length && !o.cropX && !o.cropY && !o.clipPath) {
    const im = await getImg(o.getSrc());
    const [x, y] = map(...pt(T(-o.width / 2, o.height / 2)));
    pg.drawImage(im, { x, y, width: o.width * o.scaleX, height: o.height * o.scaleY, rotate: PL.degrees(R - (o.angle || 0)), opacity: o.opacity });
    return;
  }
  // raster fallback (paths, arrows, ellipses, groups, styled text…)
  const mult = 4; const c = o.toCanvasElement({ multiplier: mult, enableRetinaScaling: false });
  if (!c.width || !c.height) return;
  const ctr = o.getCenterPoint(); const w = c.width / mult, h = c.height / mult;
  const im = await getImg(c.toDataURL('image/png'));
  const [x, y] = map(ctr.x - w / 2, ctr.y + h / 2);
  pg.drawImage(im, { x, y, width: w, height: h, rotate: PL.degrees(R) });
}
const pt = P => [P.x, P.y];

/* ---------- downloads ---------- */
let DL = null; (async () => { try { DL = await window.claude?.use?.('downloads'); } catch (e) { } })();
async function saveFile(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: name.endsWith('.pdf') ? 'application/pdf' : name.endsWith('.zip') ? 'application/zip' : name.endsWith('.png') ? 'image/png' : 'application/octet-stream' });
  if (window.desktopAPI) {
    try { const buf = new Uint8Array(await blob.arrayBuffer()); const r = await window.desktopAPI.saveFile(name, buf, S.path || null); if (r) { toast('Saqlandi: ' + r); return true; } return false; }
    catch (e) { toast('Saqlab bo\'lmadi: ' + e.message, 1); return false; }
  }
  if (DL) {
    try { await DL.save({ filename: name, data: blob }); toast('Saqlandi: ' + name); return true; }
    catch (e) { if (e?.code === 'declined') toast('Saqlash bekor qilindi'); else if (e?.code === 'rate_limited') toast('Biroz kutib qayta urinib ko\'ring', 1); else { toast('Saqlab bo\'lmadi: ' + (e?.message || e?.code || e), 1); } return false; }
  }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('Yuklab olinmoqda: ' + name); return true; }
  catch (e) { toast('Bu oynada yuklab olish ishlamaydi', 1); return false; }
}

/* ---------- tiny zip (store) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function makeZip(files) {
  const enc = new TextEncoder(); const parts = []; const cd = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), d = f.data, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, d);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cd.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + d.length;
  }
  const cdl = cd.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdl, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

/* ---------- high-level actions ---------- */
const outName = (suf = '') => (S.name || 'hujjat') + suf + '.pdf';
async function savePdf() {
  if (!S.pages.length) return;
  for (const p of S.pages) if (p.fc?.getActiveObject()?.isEditing) p.fc.getActiveObject().exitEditing();
  busy('PDF tayyorlanmoqda…');
  try { const bytes = await buildPdf(); busy(false); if (await saveFile(outName('_tahrir'), bytes)) S.dirty = false; }
  catch (e) { console.error(e); busy(false); toast('Saqlashda xato: ' + e.message, 1); }
}
async function exportPages(idxs, name) { busy('Ajratilmoqda…'); try { const b = await buildPdf({ pages: idxs, fresh: true }); busy(false); await saveFile(name, b); } catch (e) { busy(false); toast('Xato: ' + e.message, 1); } }
async function splitPdf(groups) {
  busy('Bo\'linmoqda…');
  try { const files = []; for (let g = 0; g < groups.length; g++) { busy(`Bo'linmoqda… ${g + 1}/${groups.length}`); const b = await buildPdf({ pages: groups[g], fresh: true }); files.push({ name: `${S.name || 'hujjat'}_${String(g + 1).padStart(2, '0')}_s${groups[g][0] + 1}-${groups[g][groups[g].length - 1] + 1}.pdf`, data: b }); }
    busy(false); await saveFile((S.name || 'hujjat') + '_qismlar.zip', makeZip(files)); } catch (e) { busy(false); toast('Xato: ' + e.message, 1); }
}
async function pagesToPng(idxs, scale = 2) {
  busy('Rasmga aylantirilmoqda…');
  try {
    if (idxs.length === 1) { const r = await rasterPage(S.pages[idxs[0]], scale, true, 'image/png'); busy(false); await saveFile(`${S.name || 'sahifa'}_${idxs[0] + 1}.png`, new Blob([dataURLtoU8(r.url)], { type: 'image/png' })); return; }
    const files = []; for (const i of idxs) { busy(`Rasm ${files.length + 1}/${idxs.length}`); const r = await rasterPage(S.pages[i], scale, true, 'image/png'); files.push({ name: `${S.name || 'sahifa'}_${String(i + 1).padStart(3, '0')}.png`, data: dataURLtoU8(r.url) }); }
    busy(false); await saveFile((S.name || 'hujjat') + '_rasmlar.zip', makeZip(files));
  } catch (e) { busy(false); toast('Xato: ' + e.message, 1); }
}
