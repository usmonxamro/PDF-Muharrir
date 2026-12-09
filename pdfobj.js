'use strict';
/* ===== PDF Muharrir — deep page analysis: content-stream interpreter, native object edit ===== */
/* Each page's content stream is parsed and executed (CTM, text state, paths, XObjects, marked content).
   Every painted thing becomes an element with an exact bbox and its byte range in the stream, so it can be
   selected, deleted, moved, scaled or replaced without touching anything underneath. */

const OBJ = { sel: new Set(), filt: { text: true, image: true, path: true, form: true, annot: true }, drag: null, hover: null, cache: new Map() };
const KN = { text: 'Matn', image: 'Rasm', path: 'Vektor', form: 'Guruh (Form XObject)', annot: 'Izoh/annotatsiya', inline: 'Rasm (ichki)', shade: 'Gradient' };
const KCOL = { text: '#1d4ed8', image: '#118a3a', inline: '#118a3a', path: '#f77f00', form: '#7b2cbf', annot: '#c8281f', shade: '#0891b2' };

/* ---------- matrices ---------- */
const MI = [1, 0, 0, 1, 0, 0];
const mmul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
const mpt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const minv = m => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const bbAdd = (b, x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
const bbNew = () => [Infinity, Infinity, -Infinity, -Infinity];
const bbRect = (m, x0, y0, x1, y1) => { const b = bbNew(); for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) bbAdd(b, ...mpt(m, x, y)); return b; };

/* ---------- tokenizer/parser ---------- */
function parseContent(s) {
  const n = s.length; let i = 0; const ops = []; let args = []; let argSt = -1;
  const WS = ' \n\r\t\f\0', DL = '()<>[]{}/%';
  const isWS = c => WS.includes(c);
  function lit() { let d = 1, out = ''; i++; while (i < n && d) { let c = s[i]; if (c === '\\') { i++; c = s[i]; const E = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' }; if (E[c] != null) { out += E[c]; i++; } else if (/[0-7]/.test(c)) { let o = ''; while (o.length < 3 && /[0-7]/.test(s[i])) o += s[i++]; out += String.fromCharCode(parseInt(o, 8) & 255); } else if (c === '\r' || c === '\n') { i++; if (c === '\r' && s[i] === '\n') i++; } else { out += c; i++; } continue; } if (c === '(') d++; else if (c === ')') { d--; if (!d) { i++; break; } } out += c; i++; } return { s: out }; }
  function hex() { const e = s.indexOf('>', i); const h = s.slice(i + 1, e < 0 ? n : e).replace(/[^0-9a-fA-F]/g, ''); i = e < 0 ? n : e + 1; let out = ''; for (let k = 0; k < h.length; k += 2) out += String.fromCharCode(parseInt((h[k] + (h[k + 1] || '0')), 16)); return { s: out }; }
  function dict() { const st = i; let d = 0; while (i < n) { if (s[i] === '(') { lit(); continue; } if (s[i] === '<' && s[i + 1] === '<') { d++; i += 2; continue; } if (s[i] === '>' && s[i + 1] === '>') { d--; i += 2; if (!d) break; continue; } i++; } return { d: s.slice(st, i) }; }
  function obj() {
    const c = s[i];
    if (c === '(') return lit();
    if (c === '<') return s[i + 1] === '<' ? dict() : hex();
    if (c === '[') { i++; const a = []; while (i < n) { skip(); if (s[i] === ']') { i++; break; } const v = obj(); if (v === undefined) { i++; continue; } a.push(v); } return a; }
    if (c === '/') { const st = ++i; while (i < n && !isWS(s[i]) && !DL.includes(s[i])) i++; return { nm: s.slice(st, i) }; }
    const st = i; while (i < n && !isWS(s[i]) && !DL.includes(s[i])) i++;
    const t = s.slice(st, i); if (!t) return undefined;
    if (/^[+\-.\d]/.test(t)) return parseFloat(t);
    if (t === 'true') return true; if (t === 'false') return false; if (t === 'null') return null;
    i = st; return undefined; // keyword
  }
  function skip() { while (i < n) { if (isWS(s[i])) i++; else if (s[i] === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; } else break; } }
  while (true) {
    skip(); if (i >= n) break;
    const st = i; const c = s[i];
    if (c === ')' || c === ']' || c === '>' || c === '{' || c === '}') { i++; continue; }
    const v = obj();
    if (v !== undefined) { if (argSt < 0) argSt = st; args.push(v); continue; }
    while (i < n && !isWS(s[i]) && !DL.includes(s[i])) i++;
    let op = s.slice(st, i); if (!op) { i++; continue; }
    if (op === 'BI') { // inline image: dict until ID, then data until EI
      const idm = /\sID[\s]/g; idm.lastIndex = i; const r1 = idm.exec(s); const re = /\sEI(?=[\s]|$)/g; re.lastIndex = r1 ? r1.index + 4 : i; const r2 = re.exec(s);
      const hdr = s.slice(i, r1 ? r1.index : i); i = r2 ? r2.index + r2[0].length : n;
      ops.push({ op: 'BI', args: [hdr], st, en: i }); args = []; argSt = -1; continue;
    }
    ops.push({ op, args, st: argSt < 0 ? st : argSt, ost: st, en: i }); args = []; argSt = -1;
  }
  return ops;
}

/* ---------- font width helpers ---------- */
function fontInfo(doc, fdict, cache) {
  if (!fdict) return { w: () => 500, two: false };
  const key = fdict.toString().slice(0, 200) + (fdict.__k || '');
  if (cache.has(fdict)) return cache.get(fdict);
  const N = PL.PDFName.of, L = o => (o instanceof PL.PDFRef ? doc.context.lookup(o) : o);
  const st = String(fdict.get(N('Subtype')) || '');
  let info;
  if (st === '/Type0') {
    const df = L(L(fdict.get(N('DescendantFonts')))?.get?.(0));
    const dw = +(df?.get?.(N('DW'))?.asNumber?.() ?? 1000); const W = L(df?.get?.(N('W'))); const map = new Map();
    if (W instanceof PL.PDFArray) { const a = W.asArray().map(L); for (let k = 0; k < a.length;) { const c0 = a[k].asNumber(); const nx = a[k + 1]; if (nx instanceof PL.PDFArray) { nx.asArray().map(L).forEach((w, j) => map.set(c0 + j, w.asNumber())); k += 2; } else { const c1 = nx.asNumber(), w = a[k + 2].asNumber(); for (let c = c0; c <= c1 && c - c0 < 65536; c++) map.set(c, w); k += 3; } } }
    info = { two: true, w: c => map.get(c) ?? dw };
  } else {
    const fc = +(L(fdict.get(N('FirstChar')))?.asNumber?.() ?? 0); const Wd = L(fdict.get(N('Widths')));
    const ws = Wd instanceof PL.PDFArray ? Wd.asArray().map(x => L(x).asNumber()) : null;
    const bf = String(fdict.get(N('BaseFont')) || ''); const mono = /Courier/i.test(bf);
    info = { two: false, w: c => (ws && ws[c - fc] != null ? ws[c - fc] : mono ? 600 : c === 32 ? 278 : 520), t3: st === '/Type3' };
  }
  cache.set(fdict, info); return info;
}

/* ---------- interpreter ---------- */
function interpret(doc, s, resources, baseCTM, out, depth, ctx) {
  const N = PL.PDFName.of, L = o => (o instanceof PL.PDFRef ? doc.context.lookup(o) : o);
  const ops = parseContent(s);
  const res = L(resources);
  const sub = (k, name) => { try { const d = L(res?.get?.(N(k))); const v = d?.get?.(N(name)); return { ref: v instanceof PL.PDFRef ? v : null, obj: L(v) }; } catch (e) { return { ref: null, obj: null }; } };
  let g = { ctm: baseCTM.slice(), lw: 1 }; const gst = [];
  let T = null; let tf = { font: null, fs: 12, tc: 0, tw: 0, th: 1, tl: 0, rise: 0, tr: 0 }; let tfStack = [];
  let path = null; let clipPending = false; const mc = [];
  const ctxMC = () => { let wm = false, oc = null, art = false; for (const m of mc) { if (m.wm) wm = true; if (m.oc) oc = m.oc; if (m.art) art = true; } return { wm: wm || ctx.wm, oc: oc || ctx.oc, art: art || ctx.art }; };
  const els = []; let textRun = null;
  const flushText = () => { if (textRun) { els.push(textRun); textRun = null; } };
  const addPt = (x, y) => { if (!path) path = { b: bbNew(), start: null }; bbAdd(path.b, ...mpt(g.ctm, x, y)); };
  for (let k = 0; k < ops.length; k++) {
    const o = ops[k], a = o.args, op = o.op;
    const num = j => (typeof a[j] === 'number' ? a[j] : 0);
    switch (op) {
      case 'q': gst.push({ ctm: g.ctm.slice(), lw: g.lw }); tfStack.push({ ...tf }); break;
      case 'Q': if (gst.length) { g = gst.pop(); tf = { ...tf, ...(tfStack.pop() || {}) }; } break;
      case 'cm': g.ctm = mmul(a.slice(0, 6).map(Number), g.ctm); break;
      case 'w': g.lw = num(0); break;
      case 'm': case 'l': if (!path) path = { b: bbNew(), start: k }; if (path.start == null) path.start = k; addPt(num(0), num(1)); break;
      case 'c': if (!path) path = { b: bbNew(), start: k }; addPt(num(0), num(1)); addPt(num(2), num(3)); addPt(num(4), num(5)); break;
      case 'v': case 'y': if (!path) path = { b: bbNew(), start: k }; addPt(num(0), num(1)); addPt(num(2), num(3)); break;
      case 're': { if (!path) path = { b: bbNew(), start: k }; if (path.start == null) path.start = k; const [x, y, w, h] = [num(0), num(1), num(2), num(3)]; addPt(x, y); addPt(x + w, y + h); addPt(x + w, y); addPt(x, y + h); break; }
      case 'h': break;
      case 'W': case 'W*': clipPending = true; break;
      case 'S': case 's': case 'f': case 'F': case 'f*': case 'B': case 'B*': case 'b': case 'b*': {
        if (path && isFinite(path.b[0])) {
          const stroke = /^[SsBb]/.test(op); const sc = Math.hypot(g.ctm[0], g.ctm[1]) * g.lw / 2; const b = path.b.slice(); if (stroke) { b[0] -= sc; b[1] -= sc; b[2] += sc; b[3] += sc; }
          els.push({ k: 'path', b, o0: path.start ?? k, o1: k, paint: k, stroke, fill: !/^[Ss]$/.test(op), clip: clipPending, ctm: g.ctm.slice(), ...ctxMC() });
        }
        path = null; clipPending = false; break;
      }
      case 'n': path = null; clipPending = false; break;
      case 'BT': T = { tm: MI.slice(), tlm: MI.slice() }; break;
      case 'ET': T = null; flushText(); break;
      case 'Tf': { const f = sub('Font', a[0]?.nm); tf.font = f.obj; tf.fs = num(1); break; }
      case 'Tc': tf.tc = num(0); break; case 'Tw': tf.tw = num(0); break; case 'Tz': tf.th = num(0) / 100; break;
      case 'TL': tf.tl = num(0); break; case 'Ts': tf.rise = num(0); break; case 'Tr': tf.tr = num(0); break;
      case 'Td': case 'TD': if (T) { if (op === 'TD') tf.tl = -num(1); T.tlm = mmul([1, 0, 0, 1, num(0), num(1)], T.tlm); T.tm = T.tlm.slice(); } break;
      case 'Tm': if (T) { T.tlm = a.slice(0, 6).map(Number); T.tm = T.tlm.slice(); } break;
      case 'T*': if (T) { T.tlm = mmul([1, 0, 0, 1, 0, -tf.tl], T.tlm); T.tm = T.tlm.slice(); } break;
      case 'Tj': case 'TJ': case "'": case '"': {
        if (!T) break;
        if (op === "'" || op === '"') { if (op === '"') { tf.tw = num(0); tf.tc = num(1); } T.tlm = mmul([1, 0, 0, 1, 0, -tf.tl], T.tlm); T.tm = T.tlm.slice(); }
        const fi = fontInfo(doc, tf.font, ctx.fonts);
        const parts = op === 'TJ' ? (Array.isArray(a[0]) ? a[0] : []) : [a[a.length - 1]];
        const trm0 = mmul(mmul([tf.fs * tf.th, 0, 0, tf.fs, 0, tf.rise], T.tm), g.ctm);
        let adv = 0; let txt = '';
        for (const p of parts) {
          if (typeof p === 'number') { adv -= p / 1000 * tf.fs * tf.th; continue; }
          const str = p?.s || '';
          if (fi.two) { for (let j = 0; j + 1 < str.length; j += 2) { const c = (str.charCodeAt(j) << 8) | str.charCodeAt(j + 1); adv += (fi.w(c) / 1000 * tf.fs + tf.tc) * tf.th; } }
          else for (let j = 0; j < str.length; j++) { const c = str.charCodeAt(j); adv += (fi.w(c) / 1000 * tf.fs + tf.tc + (c === 32 ? tf.tw : 0)) * tf.th; txt += c >= 32 && c < 127 ? str[j] : c >= 160 ? String.fromCharCode(c) : ''; }
        }
        const sx = tf.fs * tf.th || 1;
        const tr = mmul([1, 0, 0, 1, 0, 0], mmul(T.tm, g.ctm));
        const b = bbNew(); const d = tf.fs * 0.25, u = tf.fs * 0.9;
        for (const [x, y] of [[0, -d], [adv, -d], [0, u], [adv, u]]) bbAdd(b, ...mpt(tr, x, y + tf.rise));
        T.tm = mmul([1, 0, 0, 1, adv, 0], T.tm); o.adv = adv; o.fsth = sx;
        const invisible = tf.tr === 3 || tf.tr === 7;
        if (invisible || !isFinite(b[0])) break;
        const base = mpt(tr, 0, tf.rise); const size = tf.fs * Math.hypot(tr[2], tr[3]);
        // merge into run if same line & close
        if (textRun && Math.abs(textRun.base[1] - base[1]) < size * 0.3 && b[0] - textRun.b[2] < size * 1.2 && b[0] - textRun.b[2] > -size) {
          textRun.ops.push({ k, tr: tf.tr }); bbAdd(textRun.b, b[0], b[1]); bbAdd(textRun.b, b[2], b[3]); textRun.raw += txt; textRun.o1 = k;
        } else { flushText(); textRun = { k: 'text', b, ops: [{ k, tr: tf.tr }], o0: k, o1: k, base, size, raw: txt, ...ctxMC() }; }
        break;
      }
      case 'Do': {
        const nm = a[0]?.nm; const x = sub('XObject', nm); const xo = x.obj; if (!xo) break;
        const st = String(xo.dict?.get(N('Subtype')) || '');
        if (st === '/Image') { els.push({ k: 'image', b: bbRect(g.ctm, 0, 0, 1, 1), o0: k, o1: k, name: nm, ref: x.ref?.toString(), ctm: g.ctm.slice(), w: +(xo.dict.get(N('Width'))?.asNumber?.() || 0), h: +(xo.dict.get(N('Height'))?.asNumber?.() || 0), len: xo.contents?.length || 0, ...ctxMC() }); }
        else if (st === '/Form') {
          const mtx = L(xo.dict.get(N('Matrix'))); const M = mtx instanceof PL.PDFArray ? mtx.asArray().map(v => L(v).asNumber()) : MI;
          const BB = L(xo.dict.get(N('BBox'))); const bb = BB instanceof PL.PDFArray ? BB.asArray().map(v => L(v).asNumber()) : [0, 0, 1, 1];
          const fctm = mmul(M, g.ctm);
          // look inside to describe it and to find whether it is a watermark/OC group
          let inner = [], oc = null;
          try { const oc0 = xo.dict.get(N('OC')); if (oc0) { const od = L(oc0); oc = od?.get?.(N('Name'))?.decodeText?.() || 'OC'; } } catch (e) { }
          if (depth < 3) { try { const u = xo instanceof PL.PDFRawStream ? PL.decodePDFRawStream(xo).decode() : xo.getContents(); inner = interpret(doc, u8ToLatin1(u), xo.dict.get(N('Resources')) || res, fctm, null, depth + 1, { ...ctx, oc: oc || ctxMC().oc }); } catch (e) { } }
          const cnt = {}; inner.forEach(e => cnt[e.k] = (cnt[e.k] || 0) + 1);
          const b = inner.length ? inner.reduce((acc, e) => { bbAdd(acc, e.b[0], e.b[1]); bbAdd(acc, e.b[2], e.b[3]); return acc; }, bbNew()) : bbRect(fctm, bb[0], bb[1], bb[2], bb[3]);
          const fb = bbRect(fctm, bb[0], bb[1], bb[2], bb[3]); b[0] = Math.max(b[0], fb[0]); b[1] = Math.max(b[1], fb[1]); b[2] = Math.min(b[2], fb[2]); b[3] = Math.min(b[3], fb[3]);
          const mcx = ctxMC();
          els.push({ k: 'form', b, o0: k, o1: k, name: nm, ref: x.ref?.toString(), ctm: g.ctm.slice(), inner: cnt, innerTxt: inner.filter(e => e.k === 'text').map(e => e.raw).join(' ').slice(0, 80), ...mcx, oc: oc || mcx.oc });
        }
        break;
      }
      case 'BI': els.push({ k: 'inline', b: bbRect(g.ctm, 0, 0, 1, 1), o0: k, o1: k, ctm: g.ctm.slice(), ...ctxMC() }); break;
      case 'sh': break;
      case 'BMC': mc.push({ tag: a[0]?.nm, art: a[0]?.nm === 'Artifact' }); break;
      case 'BDC': {
        const tag = a[0]?.nm; let props = a[1]; let txt = props?.d || '';
        let oc = null;
        if (props?.nm) { const pr = sub('Properties', props.nm).obj; txt = String(pr || ''); if (tag === 'OC') { try { oc = pr?.get?.(N('Name'))?.decodeText?.() || props.nm; } catch (e) { oc = props.nm; } } }
        mc.push({ tag, art: tag === 'Artifact', wm: tag === 'Artifact' && /\/Watermark\b/.test(txt), oc });
        break;
      }
      case 'EMC': mc.pop(); break;
    }
  }
  flushText();
  if (out) { out.ops = ops; }
  return els;
}

/* ---------- page analysis ---------- */
async function libDocOf(d) {
  if (d._lib && d._lib.bytes === d.bytes) return d._lib.doc;
  const doc = await PL.PDFDocument.load(d.bytes, { ignoreEncryption: true, updateMetadata: false });
  d._lib = { bytes: d.bytes, doc }; return doc;
}
async function analyzePage(p) {
  if (!p.src) return null;
  const d = S.docs[p.src]; const key = p.src + ':' + p.idx;
  const c = OBJ.cache.get(key); if (c && c.bytes === d.bytes) return c;
  const doc = await libDocOf(d);
  if (doc.isEncrypted) return { els: [], enc: true, bytes: d.bytes };
  const pg = doc.getPage(p.idx);
  const s = pageContent(doc, pg); const out = {};
  const ctx = { fonts: new Map(), wm: false, oc: null };
  let els = [];
  try { els = interpret(doc, s, pg.node.Resources(), MI, out, 0, ctx); } catch (e) { console.warn('analyze', e); }
  // annotations
  const N = PL.PDFName.of, L = o => (o instanceof PL.PDFRef ? doc.context.lookup(o) : o);
  const A = pg.node.Annots();
  if (A) A.asArray().forEach((ref, ai) => { const an = L(ref); const r = L(an?.get?.(N('Rect'))); if (!(r instanceof PL.PDFArray)) return; const v = r.asArray().map(x => L(x).asNumber()); const st = String(an.get(N('Subtype')) || '').slice(1); if (st === 'Popup') return; els.push({ k: 'annot', b: [Math.min(v[0], v[2]), Math.min(v[1], v[3]), Math.max(v[0], v[2]), Math.max(v[1], v[3])], ai, ref: ref.toString(), sub: st, wm: st === 'Watermark' }); });
  els = els.filter(e => isFinite(e.b[0]) && e.b[2] - e.b[0] < 1e5);
  els.forEach((e, i) => e.id = i);
  const an = { els, ops: out.ops || [], s, bytes: d.bytes, n: els.length };
  OBJ.cache.set(key, an); return an;
}
function elViewRect(p, e) { // PDF user space bbox → view coords at scale 1
  const vp = viewportOf(p); const r = vp.convertToViewportRectangle(e.b);
  return [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
}
function viewportOf(p) { // same math as pdf.js PageViewport at scale 1
  const R = rotOf(p); const k = R + ':' + (p.view || []).join(','); if (p._vp && p._vpk === k) return p._vp;
  const [x0, y0, x1, y1] = p.view || [0, 0, p.w, p.h]; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const [A, B, C, D] = R === 90 ? [0, 1, 1, 0] : R === 180 ? [-1, 0, 0, 1] : R === 270 ? [0, -1, -1, 0] : [1, 0, 0, -1];
  const ox = A === 0 ? Math.abs(cy - y0) : Math.abs(cx - x0), oy = A === 0 ? Math.abs(cx - x0) : Math.abs(cy - y0);
  const t = [A, B, C, D, ox - A * cx - C * cy, oy - B * cx - D * cy]; const ti = minv(t);
  p._vp = { transform: t, convertToViewportPoint: (x, y) => mpt(t, x, y), convertToPdfPoint: (x, y) => mpt(ti, x, y), convertToViewportRectangle: r => [...mpt(t, r[0], r[1]), ...mpt(t, r[2], r[3])] };
  p._vpk = k; return p._vp;
}
function elLabel(e) {
  if (e.k === 'text') return (e.raw || '').trim().slice(0, 40) || 'Matn';
  if (e.k === 'image') return `Rasm ${e.w}×${e.h}px`;
  if (e.k === 'form') { const c = e.inner || {}; const parts = Object.entries(c).map(([k, v]) => `${v} ${(KN[k] || k).toLowerCase()}`); return (e.innerTxt ? '“' + e.innerTxt.slice(0, 24) + '” ' : '') + (parts.length ? '(' + parts.join(', ') + ')' : 'Guruh'); }
  if (e.k === 'annot') return e.sub + ' izohi';
  if (e.k === 'path') return (e.fill && e.stroke ? 'Shakl' : e.fill ? 'To\'ldirilgan shakl' : 'Chiziq') + (e.clip ? ' (kesish)' : '');
  return KN[e.k] || e.k;
}
function elTags(e) { const t = []; if (e.wm) t.push('Suv belgisi'); if (e.oc) t.push('Qatlam: ' + e.oc); else if (e.art) t.push('Artefakt'); return t; }

/* ---------- edits ---------- */
async function applyEdits(p, edits, annDel = [], extra) {
  // edits: [{st,en,txt}] on decoded page content string
  const d = S.docs[p.src]; const doc = await libDocOf(d); const pg = doc.getPage(p.idx);
  const an = await analyzePage(p);
  if (edits.length) {
    edits.sort((a, b) => b.st - a.st); let s = an.s;
    for (const e of edits) s = s.slice(0, e.st) + e.txt + s.slice(e.en);
    setPageContent(doc, pg, s);
  }
  if (annDel.length) { const A = pg.node.Annots(); if (A) { const set = new Set(annDel); const keep = A.asArray().filter((r, i) => !set.has(i)); pg.node.set(PL.PDFName.of('Annots'), doc.context.obj(keep)); } }
  if (extra) await extra(doc, pg);
  await setDocBytes(d, await doc.save({ useObjectStreams: false }));
}
async function setDocBytes(d, bytes) {
  try { d.pdf.destroy(); } catch (e) { }
  d.bytes = bytes; d._lib = null;
  d.pdf = await pdfjsLib.getDocument({ data: bytes.slice(0), standardFontDataUrl: 'lib/fonts/', password: d.pass || undefined, isEvalSupported: false }).promise;
  try { const vis = fileLayers ? null : null; const old = d.occ; d.occ = await d.pdf.getOptionalContentConfig(); if (old) { try { for (const [id, g] of Object.entries(old.getGroups() || {})) if (!g.visible) d.occ.setVisibility(id, false); } catch (e) { } } } catch (e) { d.occ = null; }
  for (const p of S.pages) if (p.src === d.id) { p._txt = null; }
  rerenderDoc(d.id); S.dirty = true;
}
function editsFor(an, e, mode, arg) {
  const ops = an.ops; const E = [];
  if (e.k === 'text') {
    if (mode === 'del') for (const t of e.ops) {
      const o = ops[t.k]; let follow = false;
      for (let j = t.k + 1; j < ops.length; j++) { const q = ops[j].op; if (q === 'ET' || q === 'Td' || q === 'TD' || q === 'Tm' || q === 'T*' || q === "'" || q === '"') break; if (q === 'Tj' || q === 'TJ') { follow = true; break; } }
      const pre = o.op === "'" ? ' T* ' : o.op === '"' ? ` ${o.args[0]} Tw ${o.args[1]} Tc T* ` : ' ';
      E.push({ st: o.st, en: o.en, txt: follow && o.fsth ? `${pre}[${(-o.adv / o.fsth * 1000).toFixed(2)}] TJ ` : pre });
    }
    return E;
  }
  if (e.k === 'annot') return E;
  if (mode === 'del') {
    if (e.k === 'path') { const o = ops[e.paint]; E.push({ st: o.ost, en: o.en, txt: e.clip ? 'n' : 'n' }); }
    else { const o = ops[e.o0]; E.push({ st: o.st, en: o.en, txt: ' ' }); }
  } else if (mode === 'xf') { // arg: matrix in PDF user space applied to element
    const L = minv(e.ctm || MI); const M = mmul(mmul(e.ctm || MI, arg), L); // conjugate into local space
    const st = ops[e.o0].st, en = ops[e.o1].en;
    E.push({ st, en: st, txt: `q ${M.map(v => +v.toFixed(5)).join(' ')} cm ` }); E.push({ st: en, en, txt: ' Q ' });
  }
  return E;
}

/* ---------- overlay & interaction ---------- */
function objLayer(p) {
  let c = p.el.querySelector('canvas.objlay');
  if (!c) { c = document.createElement('canvas'); c.className = 'objlay'; p.el.append(c); bindObjLayer(p, c); }
  return c;
}
function clearObjLayers() { $('#objbar')?.remove(); $$('canvas.objlay').forEach(c => c.remove()); OBJ.sel.clear(); OBJ.selPage = null; }
async function drawObjLayer(p) {
  if (S.tool !== 'pdfobj' || !p.el) return;
  const c = objLayer(p); const [vw, vh] = vdims(p); const z = S.zoom, r = dpr();
  c.width = vw * z * r; c.height = vh * z * r; c.style.width = vw * z + 'px'; c.style.height = vh * z + 'px';
  const an = p.src ? await analyzePage(p) : null; p._an = an;
  const x = c.getContext('2d'); x.setTransform(z * r, 0, 0, z * r, 0, 0); x.clearRect(0, 0, vw, vh);
  if (!an) return;
  const selHere = OBJ.selPage === p;
  for (const e of an.els) {
    if (!OBJ.filt[e.k === 'inline' ? 'image' : e.k]) continue;
    const [x0, y0, x1, y1] = elViewRect(p, e); const col = KCOL[e.k];
    const sel = selHere && OBJ.sel.has(e.id), hov = OBJ.hover && OBJ.hover.p === p && OBJ.hover.id === e.id;
    let dx = 0, dy = 0; if (sel && OBJ.drag?.moving && OBJ.drag.p === p) { dx = OBJ.drag.dx; dy = OBJ.drag.dy; }
    x.lineWidth = (sel ? 2 : 1) / z; x.strokeStyle = col; x.setLineDash(e.wm || e.oc ? [4 / z, 3 / z] : []);
    if (sel || hov) { x.fillStyle = col + (sel ? '33' : '1f'); x.fillRect(x0 + dx, y0 + dy, x1 - x0, y1 - y0); }
    x.globalAlpha = sel || hov ? 1 : 0.45; x.strokeRect(x0 + dx, y0 + dy, Math.max(1 / z, x1 - x0), Math.max(1 / z, y1 - y0)); x.globalAlpha = 1;
  }
  if (OBJ.selPage === p && !OBJ.drag) objBar(); else if (OBJ.drag?.p === p) $('#objbar')?.remove();
  if (OBJ.drag?.marq && OBJ.drag.p === p) { const m = OBJ.drag; x.setLineDash([5 / z, 4 / z]); x.strokeStyle = '#00695a'; x.lineWidth = 1 / z; x.fillStyle = 'rgba(0,105,90,.08)'; const rx = Math.min(m.x0, m.x1), ry = Math.min(m.y0, m.y1); x.fillRect(rx, ry, Math.abs(m.x1 - m.x0), Math.abs(m.y1 - m.y0)); x.strokeRect(rx, ry, Math.abs(m.x1 - m.x0), Math.abs(m.y1 - m.y0)); }
}
function pickAt(p, x, y) {
  const an = p._an; if (!an) return null; let best = null, ba = Infinity;
  for (const e of an.els) { if (!OBJ.filt[e.k === 'inline' ? 'image' : e.k]) continue; const [x0, y0, x1, y1] = elViewRect(p, e); const pad = 2; if (x >= x0 - pad && x <= x1 + pad && y >= y0 - pad && y <= y1 + pad) { const a = Math.max(4, (x1 - x0) * (y1 - y0)) * (e.k === 'form' ? 1.02 : 1); if (a < ba) { ba = a; best = e; } } }
  return best;
}
function bindObjLayer(p, c) {
  const pos = ev => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) / S.zoom, (ev.clientY - r.top) / S.zoom]; };
  c.addEventListener('pointermove', ev => {
    const [x, y] = pos(ev);
    if (OBJ.drag && OBJ.drag.p === p) { const d = OBJ.drag; if (d.marq) { d.x1 = x; d.y1 = y; } else { d.dx = x - d.x0; d.dy = y - d.y0; if (Math.hypot(d.dx, d.dy) > 3) d.moving = true; } drawObjLayer(p); return; }
    const e = pickAt(p, x, y); const h = e ? { p, id: e.id } : null;
    if ((h?.id) !== (OBJ.hover?.id) || OBJ.hover?.p !== p) { const prev = OBJ.hover?.p; OBJ.hover = h; drawObjLayer(p); if (prev && prev !== p) drawObjLayer(prev); }
    c.title = e ? `${KN[e.k]}: ${elLabel(e)}${elTags(e).length ? ' · ' + elTags(e).join(', ') : ''}` : '';
    c.style.cursor = e && OBJ.selPage === p && OBJ.sel.has(e.id) && e.k !== 'text' && e.k !== 'annot' ? 'move' : e ? 'pointer' : 'crosshair';
  });
  c.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return; ev.stopPropagation(); c.setPointerCapture(ev.pointerId); setCur(S.pages.indexOf(p), true);
    const [x, y] = pos(ev); const e = pickAt(p, x, y);
    if (OBJ.selPage !== p) { const prev = OBJ.selPage; OBJ.sel.clear(); OBJ.selPage = p; if (prev) drawObjLayer(prev); }
    if (e) {
      if (ev.shiftKey || ev.ctrlKey || ev.metaKey) { OBJ.sel.has(e.id) ? OBJ.sel.delete(e.id) : OBJ.sel.add(e.id); }
      else if (!OBJ.sel.has(e.id)) { OBJ.sel.clear(); OBJ.sel.add(e.id); }
      OBJ.drag = { p, x0: x, y0: y, dx: 0, dy: 0 };
    } else { if (!ev.shiftKey) OBJ.sel.clear(); OBJ.drag = { p, marq: true, x0: x, y0: y, x1: x, y1: y }; }
    drawObjLayer(p); UI.props();
  });
  c.addEventListener('pointerup', async ev => {
    const d = OBJ.drag; OBJ.drag = null; if (!d || d.p !== p) return;
    if (d.marq) { const x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1); if (x1 - x0 > 3 && y1 - y0 > 3) for (const e of p._an?.els || []) { if (!OBJ.filt[e.k === 'inline' ? 'image' : e.k]) continue; const r = elViewRect(p, e); if (r[0] >= x0 && r[2] <= x1 && r[1] >= y0 && r[3] <= y1) OBJ.sel.add(e.id); } drawObjLayer(p); UI.props(); return; }
    if (d.moving) await objMove(p, d.dx, d.dy); else drawObjLayer(p);
  });
  c.addEventListener('pointerleave', () => { if (OBJ.hover?.p === p) { OBJ.hover = null; drawObjLayer(p); } });
  c.addEventListener('dblclick', ev => { const [x, y] = pos(ev); const e = pickAt(p, x, y); if (e?.k === 'text') objEditText(p, [e]); });
}
async function refreshObjLayers() { for (const p of S.pages) if (p.vis && p.src) await drawObjLayer(p); }
const selEls = () => { const p = OBJ.selPage; if (!p?._an) return [null, []]; return [p, p._an.els.filter(e => OBJ.sel.has(e.id))]; };

/* view delta → PDF user-space translation */
function viewDeltaToPdf(p, dx, dy) { const vp = viewportOf(p); const a = vp.convertToPdfPoint(0, 0), b = vp.convertToPdfPoint(dx, dy); return [b[0] - a[0], b[1] - a[1]]; }
async function objRun(label, fn) { busy(label); try { await fn(); OBJ.sel.clear(); commit(); await refreshObjLayers(); UI.props(); UI.thumbs(); } catch (e) { console.error(e); toast('Xato: ' + e.message, 1); } busy(false); }
async function objDelete(all) {
  if (all) return objDeleteSimilar();
  const [p, els] = selEls(); if (!els.length) return;
  await objRun('O\'chirilmoqda…', async () => {
    const an = p._an; const E = [], A = [];
    for (const e of els) { if (e.k === 'annot') A.push(e.ai); else E.push(...editsFor(an, e, 'del')); }
    await applyEdits(p, E, A);
  });
}

/* ---------- "delete the same element on every page" ----------
   Each element gets a fingerprint independent of where it sits in the file: the same XObject, the same image
   bytes size and pixel size, the same text, the same vector path drawing, the same annotation type. Matches are
   then filtered by position (same place on the page) unless the user asks for "anywhere". */
const hashStr = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + t.length; };
function elSig(an, e) {
  if (e._sig) return e._sig;
  const nt = t => (t || '').replace(/\s+/g, ' ').trim().toLowerCase();
  let g;
  if (e.k === 'text') g = 't|' + (nt(e.raw) || 'size' + Math.round(e.size) + 'w' + Math.round(e.b[2] - e.b[0]));
  else if (e.k === 'image') g = 'i|' + e.w + 'x' + e.h + '|' + e.len;
  else if (e.k === 'inline') { const o = an.ops[e.o0]; g = 'n|' + hashStr(an.s.slice(o.st, Math.min(o.en, o.st + 20000))); }
  else if (e.k === 'form') g = 'f|' + nt(e.innerTxt) + '|' + JSON.stringify(e.inner || {}) + '|' + Math.round(e.b[2] - e.b[0]) + 'x' + Math.round(e.b[3] - e.b[1]);
  else if (e.k === 'path') { const a = an.ops[e.o0], b = an.ops[e.paint]; g = 'p|' + (e.fill ? 'F' : '') + (e.stroke ? 'S' : '') + '|' + hashStr(an.s.slice(a.st, Math.min(b.en, a.st + 40000)).replace(/\s+/g, ' ')) + '|' + Math.round(e.b[2] - e.b[0]) + 'x' + Math.round(e.b[3] - e.b[1]); }
  else if (e.k === 'annot') g = 'a|' + e.sub + '|' + Math.round(e.b[2] - e.b[0]) + 'x' + Math.round(e.b[3] - e.b[1]);
  else g = e.k;
  return (e._sig = g);
}
function samePlace(p, e, q, f) {
  const r1 = elViewRect(p, e), r2 = elViewRect(q, f); const [w1, h1] = vdims(p);
  const tol = Math.max(4, 0.012 * Math.max(w1, h1));
  const c1 = [(r1[0] + r1[2]) / 2, (r1[1] + r1[3]) / 2], c2 = [(r2[0] + r2[2]) / 2, (r2[1] + r2[3]) / 2];
  return Math.abs(c1[0] - c2[0]) < tol && Math.abs(c1[1] - c2[1]) < tol && Math.abs((r1[2] - r1[0]) - (r2[2] - r2[0])) < tol + 0.05 * (r1[2] - r1[0]) && Math.abs((r1[3] - r1[1]) - (r2[3] - r2[1])) < tol + 0.05 * (r1[3] - r1[1]);
}
function isMatch(p, an, e, q, an2, f, mode) {
  if ((e.k === 'inline' ? 'image' : e.k) !== (f.k === 'inline' ? 'image' : f.k)) return false;
  const strong = e.ref && f.ref && e.ref === f.ref && e.k !== 'annot'; // literally the same object in the file
  if (strong && mode === 'any') return true;
  if (e.wm && f.wm && e.k === 'text' && mode === 'any') return true;
  if (!strong && elSig(an, e) !== elSig(an2, f)) return false;
  return mode === 'any' ? !(e.k === 'text' && !(e.raw || '').trim()) : samePlace(p, e, q, f);
}
async function findSimilar(p, els, mode, prog) {
  const an = p._an; const out = []; let i = 0;
  for (const q of S.pages) {
    i++; if (!q.src) continue; if (prog && i % 4 === 0) { prog(i); await sleep(0); }
    const a2 = q === p ? an : await analyzePage(q); if (!a2 || a2.enc) continue;
    const hit = a2.els.filter(f => q === p ? els.includes(f) : els.some(e => isMatch(p, an, e, q, a2, f, mode)));
    if (hit.length) out.push({ q, an: a2, list: hit });
  }
  return out;
}
/* apply edits to many pages with one save per source file (fast even for hundreds of pages) */
async function applyEditsMulti(items) {
  const byDoc = new Map(); for (const it of items) { const k = it.q.src; if (!byDoc.has(k)) byDoc.set(k, []); byDoc.get(k).push(it); }
  for (const [id, list] of byDoc) {
    const d = S.docs[id]; const doc = await libDocOf(d); const done = new Set();
    for (const { q, an, list: els } of list) {
      if (done.has(q.idx)) continue; done.add(q.idx);
      const pg = doc.getPage(q.idx); const E = [], A = [], seen = new Set();
      for (const e of els) { if (e.k === 'annot') A.push(e.ai); else for (const x of editsFor(an, e, 'del')) { const k = x.st + ':' + x.en; if (!seen.has(k)) { seen.add(k); E.push(x); } } }
      if (E.length) { E.sort((a, b) => b.st - a.st); let s = an.s; for (const x of E) s = s.slice(0, x.st) + x.txt + s.slice(x.en); setPageContent(doc, pg, s); }
      if (A.length) { const AN = pg.node.Annots(); if (AN) { const set = new Set(A); pg.node.set(PL.PDFName.of('Annots'), doc.context.obj(AN.asArray().filter((r, i) => !set.has(i)))); } }
    }
    await setDocBytes(d, await doc.save({ useObjectStreams: false }));
  }
}
async function objDeleteSimilar() {
  const [p, els] = selEls(); if (!els.length) { toast('Avval sahifada elementni tanlang', 1); return; }
  const prog = i => busy(`Barcha sahifalar tahlil qilinmoqda… ${i} / ${S.pages.length}`);
  busy('Barcha sahifalar tahlil qilinmoqda…');
  let same, any;
  try { same = await findSimilar(p, els, 'same', prog); any = await findSimilar(p, els, 'any', prog); } catch (e) { busy(false); console.error(e); toast('Tahlil xatosi: ' + e.message, 1); return; }
  busy(false);
  const sum = r => ({ pages: r.length, n: r.reduce((a, x) => a + x.list.length, 0), list: r.map(x => S.pages.indexOf(x.q) + 1) });
  const A = sum(same), B = sum(any);
  const pl = l => l.length > 24 ? l.slice(0, 24).join(', ') + ' …' : l.join(', ');
  const what = els.length === 1 ? `<b>${esc(KN[els[0].k])}</b>: ${esc(elLabel(els[0]))}` : `${els.length} ta element`;
  const r = await dialog({ title: 'Barcha sahifalardan o\'chirish', body: `<p>${what}</p>
    <label class="opt"><input type="radio" name="sm" value="same" checked><span><b>Aynan shu joyda turganlari</b> — ${A.n} ta element, ${A.pages} ta sahifada<br><small>${pl(A.list)}</small></span></label>
    <label class="opt"><input type="radio" name="sm" value="any"><span><b>Sahifaning istalgan joyidagilari</b> — ${B.n} ta element, ${B.pages} ta sahifada<br><small>${pl(B.list)}</small></span></label>
    <p class="hint">Faqat shu element o'chadi — ostidagi matn, rasm va fon joyida qoladi. Bekor qilish (Ctrl+Z) bilan qaytarish mumkin.</p>`,
    actions: [{ t: 'Bekor', v: null }, { t: 'O\'chirish', dng: 1, v: () => $('input[name=sm]:checked').value }] });
  if (!r) return;
  const res = r === 'any' ? any : same;
  await objRun(`O'chirilmoqda… (${res.length} sahifa)`, async () => { await applyEditsMulti(res); });
  const n = res.reduce((a, x) => a + x.list.length, 0);
  toast(`${res.length} ta sahifadan ${n} ta element o'chirildi`);
}

/* floating action bar next to the selection (PDF objects mode) */
function objBar() {
  const [p, els] = selEls(); const key = p ? p.id + ':' + [...OBJ.sel].join(',') + ':' + S.zoom + ':' + (p._an?.bytes?.length || 0) : '';
  const old = $('#objbar'); if (old && old.dataset.k === key && key && old.parentNode === p?.el) return; old?.remove();
  if (S.tool !== 'pdfobj' || !p || !els.length || OBJ.drag) return;
  let u = [Infinity, Infinity, -Infinity, -Infinity]; for (const e of els) { const r = elViewRect(p, e); u = [Math.min(u[0], r[0]), Math.min(u[1], r[1]), Math.max(u[2], r[2]), Math.max(u[3], r[3])]; }
  const b = document.createElement('div'); b.id = 'objbar'; b.dataset.k = key; const z = S.zoom;
  const txt = els.some(e => e.k === 'text');
  b.innerHTML = `<span class="oc">${els.length === 1 ? esc(KN[els[0].k]) : els.length + ' ta'}</span><button data-ob="del" title="O'chirish (Delete)">${svg('del')}<span>O'chirish</span></button><button data-ob="delall" class="hot" title="Shu elementni barcha sahifalardan o'chirish (Shift+Delete)">${svg('layers')}<span>Barcha sahifalardan</span></button>${txt ? `<button data-ob="edit" title="Matnni tahrirlash">${svg('edittext')}<span>Tahrirlash</span></button>` : ''}`;
  p.el.append(b);
  const top = u[1] * z - b.offsetHeight - 8; b.style.left = Math.max(0, Math.min(u[0] * z, p.el.clientWidth - b.offsetWidth)) + 'px'; b.style.top = (top < 0 ? u[3] * z + 8 : top) + 'px';
  b.onpointerdown = e => e.stopPropagation();
  b.onclick = e => { const t = e.target.closest('[data-ob]'); if (!t) return; const a = t.dataset.ob; if (a === 'del') objDelete(false); if (a === 'delall') objDeleteSimilar(); if (a === 'edit') objEditText(OBJ.selPage); };
}
async function objMove(p, dx, dy) {
  const [, els] = selEls(); const mv = els.filter(e => e.k !== 'text' && e.k !== 'annot');
  if (!mv.length) { drawObjLayer(p); if (els.length) toast('Matnni surish uchun uni “Tahrirlash”ga o\'tkazing (ikki marta bosing)'); return; }
  const [tx, ty] = viewDeltaToPdf(p, dx, dy);
  await objRun('Surilmoqda…', async () => { const an = p._an; const E = []; for (const e of mv) E.push(...editsFor(an, e, 'xf', [1, 0, 0, 1, tx, ty])); await applyEdits(p, E); });
}
async function objScale(f) {
  const [p, els] = selEls(); const mv = els.filter(e => e.k !== 'text' && e.k !== 'annot'); if (!mv.length) return;
  await objRun('O\'lcham o\'zgarmoqda…', async () => { const an = p._an; const E = []; for (const e of mv) { const cx = (e.b[0] + e.b[2]) / 2, cy = (e.b[1] + e.b[3]) / 2; E.push(...editsFor(an, e, 'xf', [f, 0, 0, f, cx - f * cx, cy - f * cy])); } await applyEdits(p, E); });
}
async function objEditText(p, els) {
  els = els || selEls()[1]; const tx = els.filter(e => e.k === 'text'); if (!tx.length) return;
  const items = await lineItems(p);
  await objRun('Matn tahrirga tayyorlanmoqda…', async () => {
    const an = p._an; const E = []; const made = [];
    for (const e of tx) {
      const r = elViewRect(p, e);
      const hit = items.filter(it => { const iy = it.y - it.fs * 0.4; return it.x < r[2] && it.x + it.w > r[0] && iy > r[1] - 2 && iy < r[3] + 2; });
      const str = hit.map(h => h.str).join(' ') || e.raw || '';
      const it0 = hit[0] || { x: r[0], y: r[3] - (r[3] - r[1]) * 0.22, fs: (r[3] - r[1]) / 1.15, fam: 'sans-serif', fname: '' };
      const col = sampleColors(p, r[0], r[1], r[2] - r[0], r[3] - r[1]);
      const fam = /mono|courier/i.test(it0.fam + it0.fname) ? 'LMono' : /serif|times|roman|georgia|cambria|garamond|book/i.test(it0.fname) || it0.fam === 'serif' ? 'LSerif' : 'LSans';
      made.push(new fabric.Textbox(str, { left: r[0], top: it0.y - it0.fs * 0.879, width: Math.max(r[2] - r[0] + it0.fs * 2, 40), fontSize: it0.fs, fontFamily: fam, fontWeight: /bold|black|heavy|semibold/i.test(it0.fname) ? 'bold' : 'normal', fontStyle: /italic|oblique/i.test(it0.fname) ? 'italic' : 'normal', fill: col.ink, kind: 'edit', srcText: str, lineHeight: 1.16 }));
      E.push(...editsFor(an, e, 'del'));
    }
    await applyEdits(p, E);
    Tools.set('select'); for (const t of made) addObj(p, t, false);
    if (made.length === 1) { p.fc.setActiveObject(made[0]); made[0].enterEditing(); made[0].selectAll(); }
    p.fc.requestRenderAll();
  });
  toast('Asl matn sahifadan olib tashlandi — endi uni erkin tahrirlang va suring');
}
async function objSaveImage() {
  const [p, els] = selEls(); const e = els.find(x => x.k === 'image' || x.k === 'inline' || x.k === 'form'); if (!e) return;
  busy('Rasm ajratilmoqda…');
  try {
    let blob = null, ext = 'png';
    if (e.k === 'image') {
      const d = S.docs[p.src]; const doc = await libDocOf(d); const xo = doc.context.lookup(PL.PDFRef.of(...e.ref.split(' ').slice(0, 2).map(Number)));
      const f = String(xo.dict.get(PL.PDFName.of('Filter')) || '');
      if (/DCTDecode/.test(f) && !/Flate/.test(f)) { blob = new Blob([xo.getContents()], { type: 'image/jpeg' }); ext = 'jpg'; }
      else blob = await rawImageToPng(doc, xo);
    }
    if (!blob) { const r = elViewRect(p, e); const sc = Math.min(4, Math.max(2, (e.w || 600) / Math.max(1, r[2] - r[0]))); const full = await rasterPage(p, sc, false, 'image/png'); const c = document.createElement('canvas'); c.width = (r[2] - r[0]) * sc; c.height = (r[3] - r[1]) * sc; c.getContext('2d').drawImage(full.canvas, r[0] * sc, r[1] * sc, c.width, c.height, 0, 0, c.width, c.height); blob = await new Promise(rs => c.toBlob(rs, 'image/png')); }
    busy(false); await saveFile(`${S.name || 'rasm'}_s${S.pages.indexOf(p) + 1}.${ext}`, blob);
  } catch (err) { busy(false); toast('Rasmni olib bo\'lmadi: ' + err.message, 1); }
}
async function rawImageToPng(doc, xo) {
  const N = PL.PDFName.of, L = o => (o instanceof PL.PDFRef ? doc.context.lookup(o) : o);
  const w = L(xo.dict.get(N('Width'))).asNumber(), h = L(xo.dict.get(N('Height'))).asNumber();
  const bpc = L(xo.dict.get(N('BitsPerComponent')))?.asNumber?.() || 8; if (bpc !== 8) return null;
  const cs = String(L(xo.dict.get(N('ColorSpace'))) || ''); const nc = /RGB/.test(cs) ? 3 : /Gray/.test(cs) ? 1 : /CMYK/.test(cs) ? 4 : 0; if (!nc) return null;
  const px = PL.decodePDFRawStream(xo).decode(); if (px.length < w * h * nc) return null;
  let al = null; const sm = L(xo.dict.get(N('SMask'))); if (sm) { try { al = PL.decodePDFRawStream(sm).decode(); } catch (e) { } }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const id = c.getContext('2d').createImageData(w, h);
  for (let i = 0; i < w * h; i++) { let r, g, b; if (nc === 3) { r = px[i * 3]; g = px[i * 3 + 1]; b = px[i * 3 + 2]; } else if (nc === 1) r = g = b = px[i]; else { const C = px[i * 4] / 255, M = px[i * 4 + 1] / 255, Y = px[i * 4 + 2] / 255, K = px[i * 4 + 3] / 255; r = 255 * (1 - C) * (1 - K); g = 255 * (1 - M) * (1 - K); b = 255 * (1 - Y) * (1 - K); } id.data.set([r, g, b, al && al.length >= w * h ? al[i] : 255], i * 4); }
  c.getContext('2d').putImageData(id, 0, 0); return new Promise(rs => c.toBlob(rs, 'image/png'));
}
async function objReplaceImage(file) {
  const [p, els] = selEls(); const e = els.find(x => x.k === 'image'); if (!e || !file) return;
  const url = await normImgURL(await fileToDataURL(file));
  await objRun('Rasm almashtirilmoqda…', async () => {
    await applyEdits(p, [], [], async (doc, pg) => {
      const im = /png/.test(url.slice(0, 20)) ? await doc.embedPng(dataURLtoU8(url)) : await doc.embedJpg(dataURLtoU8(url));
      const R = pg.node.Resources(); const XO = R.lookup(PL.PDFName.of('XObject'), PL.PDFDict); XO.set(PL.PDFName.of(e.name), im.ref);
    });
  });
}
async function objToEditable() { // convert selected images/forms/paths into editable editor objects (vector→raster snapshot)
  const [p, els] = selEls(); const mv = els.filter(e => e.k !== 'text' && e.k !== 'annot'); if (!mv.length) return;
  const sc = 3; const full = await rasterPage(p, sc, false, 'image/png');
  const objs = [];
  // render only the selected elements: render page without them, diff is complex — snapshot from a page where only they exist
  const an = p._an; const keep = new Set(mv.map(e => e.id));
  const E = []; for (const e of an.els) if (!keep.has(e.id) && e.k !== 'annot') E.push(...editsFor(an, e, 'del'));
  const d = S.docs[p.src]; const doc = await PL.PDFDocument.load(d.bytes, { ignoreEncryption: true }); const pg = doc.getPage(p.idx);
  let s = an.s; E.sort((a, b) => b.st - a.st); for (const x of E) s = s.slice(0, x.st) + x.txt + s.slice(x.en); setPageContent(doc, pg, s); pg.node.delete(PL.PDFName.of('Annots'));
  const tmp = await pdfjsLib.getDocument({ data: await doc.save(), isEvalSupported: false }).promise; const tp = await tmp.getPage(p.idx + 1);
  const vp = tp.getViewport({ scale: sc, rotation: rotOf(p) }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  await tp.render({ canvasContext: c.getContext('2d'), viewport: vp, background: 'rgba(0,0,0,0)' }).promise; tmp.destroy();
  for (const e of mv) { const r = elViewRect(p, e); const cc = document.createElement('canvas'); cc.width = Math.max(1, (r[2] - r[0]) * sc); cc.height = Math.max(1, (r[3] - r[1]) * sc); cc.getContext('2d').drawImage(c, r[0] * sc, r[1] * sc, cc.width, cc.height, 0, 0, cc.width, cc.height); objs.push({ url: cc.toDataURL('image/png'), r }); }
  void full;
  await objRun('Tahrirlanadigan obyektga aylantirilmoqda…', async () => { const an2 = p._an; const E2 = []; for (const e of mv) E2.push(...editsFor(an2, e, 'del')); await applyEdits(p, E2); });
  Tools.set('select');
  for (const o of objs) { const im = await imgFromURL(o.url); im.set({ left: o.r[0], top: o.r[1], scaleX: 1 / sc, scaleY: 1 / sc, kind: 'image', lname: 'PDFdan olingan' }); addObj(p, im, false); }
  commit(); toast('Obyekt(lar) muharrir qatlamiga o\'tkazildi — endi erkin surish, aylantirish mumkin');
}
