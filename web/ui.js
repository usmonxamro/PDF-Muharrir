'use strict';
/* ===== PDF Muharrir — UI: ribbon, panels, dialogs, shortcuts ===== */
const IC = {
  open: '<path d="M3 7h6l2 2h10v10H3z"/><path d="M3 7V5h6"/>', save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  select: '<path d="M5 3l14 8-6 1.5L10 19z"/>', hand: '<path d="M8 12V5.5a1.5 1.5 0 013 0V11m0-6.5a1.5 1.5 0 013 0V11m0-4a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L4 13a1.5 1.5 0 012.5-1.6L8 13"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', edittext: '<path d="M4 6V4h10v2M9 4v12M6 16h6"/><path d="M14 20l1-4 5-5 3 3-5 5z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-8 8"/>', sign: '<path d="M3 17c3-1 4-9 7-9 2 0-1 8 1 8 1.5 0 2.5-3 4-3 1 0 1 2 2 2h4"/><path d="M3 21h18"/>',
  zin: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L20 20M7 10h6M10 7v6"/>', zout: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L20 20M7 10h6"/>',
  fitw: '<path d="M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3"/>', fitp: '<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M9 8h6M9 12h6"/>',
  highlight: '<path d="M4 20h7M9 16l-3-3 9-9 3 3z"/><path d="M6 13l-2 4 3 0"/>', pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/>', marker: '<path d="M6 20h12"/><path d="M8 16l2-6 6-6 3 3-6 6z" />',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>', ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>', line: '<path d="M5 19L19 5"/>', arrow: '<path d="M5 19L19 5M10 5h9v9"/>',
  whiteout: '<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M7 12h10" stroke-dasharray="2 2"/>', redact: '<rect x="3" y="7" width="18" height="10" rx="1" fill="currentColor"/>',
  note: '<path d="M4 4h16v11l-5 5H4z"/><path d="M15 20v-5h5"/>', check: '<path d="M5 12l4 4 10-10"/>', cross: '<path d="M6 6l12 12M18 6L6 18"/>', date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', stamp: '<path d="M9 3h6v6l-1 2h4v4H6v-4h4l-1-2z"/><path d="M5 19h14"/>',
  addpage: '<path d="M6 3h8l4 4v14H6z"/><path d="M12 10v7M8.5 13.5h7"/>', merge: '<path d="M4 4h7v7H4zM13 13h7v7h-7z"/><path d="M11 8h3a3 3 0 013 3v2"/>', rotl: '<path d="M4 10a8 8 0 112 7"/><path d="M4 4v6h6"/>', rotr: '<path d="M20 10a8 8 0 10-2 7"/><path d="M20 4v6h-6"/>',
  del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', dup: '<rect x="8" y="8" width="12" height="13" rx="1"/><path d="M4 16V3h12"/>', extract: '<path d="M6 3h8l4 4v14H6z"/><path d="M12 17V9M9 12l3-3 3 3"/>', split: '<path d="M6 3h12v7H6zM6 14h12v7H6z"/><path d="M2 12h20" stroke-dasharray="2 2"/>',
  number: '<path d="M6 3h12v18H6z"/><path d="M10 17h4M12 17v-6l-1.5 1"/>', wm: '<path d="M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11z"/>', wmlist: '<path d="M4 6h16M4 12h10M4 18h7"/><path d="M18 11c1.5 2 3 3.5 3 5a3 3 0 01-6 0c0-1.5 1.5-3 3-5z"/>', wmdel: '<path d="M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11z"/><path d="M4 4l16 16"/>',
  form: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h4M7 14h10M14 8h3v2h-3z"/>', flat: '<path d="M3 17l9 4 9-4M3 12l9 4 9-4M12 3l9 4-9 4-9-4z"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  img2pdf: '<rect x="3" y="5" width="11" height="9" rx="1"/><path d="M14 9h3l4 4v8H10v-4"/>', png: '<path d="M6 3h8l4 4v14H6z"/><circle cx="10" cy="12" r="1.5"/><path d="M18 18l-4-4-6 6"/>', compress: '<path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  pdfobj: '<rect x="3" y="3" width="8" height="8" rx="1"/><path d="M14 4h7M14 8h5"/><rect x="13" y="13" width="8" height="8" rx="1" stroke-dasharray="2 2"/><path d="M3 15l3 3 3-3M6 18v-6"/>',
  ink: '<path d="M3 20c2-1 3-3 5-3s2 2 4 2 3-3 5-6"/><path d="M15 3l6 6-7 7-4 1 1-4z"/>', eraser: '<path d="M8 20h12M5 15l9-9 5 5-8 8H8z"/><path d="M10 9l5 5"/>',
  notebook: '<rect x="5" y="3" width="15" height="18" rx="1.5"/><path d="M5 7H3M5 12H3M5 17H3M9 8h7M9 12h7M9 16h4"/>', office: '<path d="M4 4h10l6 6v10H4z"/><path d="M7 10l1.5 6 1.5-4 1.5 4L13 10"/>', penonly: '<path d="M14 4l6 6-9 9H5v-6z"/><path d="M3 21l3-3"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  delall: '<rect x="7" y="2.5" width="12" height="15" rx="1"/><path d="M5 5.5v15h11"/><path d="M10 8l6 6M16 8l-6 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>', auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16a8 8 0 000-16z" fill="currentColor"/>',
  nightpage: '<path d="M6 3h8l4 4v14H6z"/><path d="M15.5 14.5a3.5 3.5 0 01-4.5-4.5 3.5 3.5 0 104.5 4.5z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', install: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 7v6M9 10l3 3 3-3"/>', undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h11a5 5 0 010 10h-2"/>', redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H9a5 5 0 000 10h2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0112 6c6 0 10 6 10 6a17 17 0 01-3 3.6M6.3 7.6A17 17 0 002 12s4 7 10 7a9.5 9.5 0 004.5-1.1"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.7-1.5"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>'
};
const svg = k => `<svg viewBox="0 0 24 24">${IC[k] || ''}</svg>`;

const RIBBON = {
  'Bosh sahifa': [[['open', 'Ochish', 'open'], ['save', 'Saqlash', 'save'], ['print', 'Chop etish', 'print']], [['select', 'Tanlash', null, 'select'], ['hand', 'Qo\'l', null, 'hand']], [['text', 'Matn qo\'shish', null, 'text'], ['edittext', 'Matnni tahrirlash', null, 'edittext'], ['pdfobj', 'PDF obyektlari', null, 'pdfobj'], ['image', 'Rasm', 'image'], ['sign', 'Imzo', 'sign']], [['delall', 'Barcha sahifalardan o\'chirish', 'delall']], [['zout', 'Kichik', 'zout'], ['zin', 'Katta', 'zin'], ['fitw', 'Kenglik', 'fitw'], ['fitp', 'Sahifa', 'fitp']]],
  'Izoh va chizish': [[['highlight', 'Highlight', null, 'highlight'], ['pen', 'Qalam', null, 'pen'], ['marker', 'Marker', null, 'marker']], [['rect', 'To\'rtburchak', null, 'rect'], ['ellipse', 'Ellips', null, 'ellipse'], ['line', 'Chiziq', null, 'line'], ['arrow', 'Strelka', null, 'arrow']], [['note', 'Izoh', null, 'note'], ['stamp', 'Shtamp', 'stamp'], ['check', 'Belgi ✓', null, 'check'], ['cross', 'Belgi ✗', null, 'cross'], ['date', 'Sana', null, 'date']], [['whiteout', 'Oq bo\'yoq', null, 'whiteout'], ['redact', 'Maxfiylash', null, 'redact']]],
  'Qo\'lda yozish': [[['ink', 'Ruchka', null, 'ink'], ['marker', 'Marker', null, 'inkhl'], ['eraser', 'O\'chirg\'ich', null, 'eraser']], [['penonly', 'Faqat qalam', 'penonly']], [['notebook', 'Yangi daftar', 'notebook'], ['addpage', 'Daftar sahifasi', 'addpaper']]],
  'Sahifalar': [[['addpage', 'Bo\'sh sahifa', 'addpage'], ['merge', 'PDF qo\'shish', 'merge'], ['dup', 'Nusxa', 'duppage']], [['rotl', 'Chapga', 'rotl'], ['rotr', 'O\'ngga', 'rotr'], ['del', 'O\'chirish', 'delpage']], [['extract', 'Ajratib olish', 'extract'], ['split', 'Bo\'lish', 'split']], [['number', 'Raqam / Kolontitul', 'numbers']]],
  'Suv belgisi': [[['wm', 'Suv belgisi qo\'shish', 'wm'], ['wmlist', 'Boshqarish', 'wmlist']], [['wmdel', 'Fayldagi suv belgisini olib tashlash', 'wmstrip'], ['delall', 'Tanlanganni barcha sahifalardan o\'chirish', 'delall']], [['layers', 'Qatlamlar paneli', 'layerspanel']]],
  'Forma': [[['form', 'Formani to\'ldirish', 'form'], ['flat', 'Formani tekislash', 'flatten']], [['check', 'Belgi ✓', null, 'check'], ['text', 'Matn maydoni', null, 'text'], ['date', 'Sana', null, 'date'], ['sign', 'Imzo', 'sign']]],
  'Konvertatsiya': [[['office', 'Word/Excel/PPT → PDF', 'office'], ['img2pdf', 'Rasmlardan PDF', 'img2pdf'], ['png', 'PDF → PNG', 'png']], [['compress', 'Siqish', 'compress'], ['info', 'Hujjat xususiyatlari', 'meta']], [['install', 'Kompyuterga o\'rnatish', 'install']]]
};
let curTab = 'Bosh sahifa';
function buildRibbon() {
  $('#tabs').innerHTML = Object.keys(RIBBON).map(t => `<button data-t="${t}" class="${t === curTab ? 'on' : ''}">${t}</button>`).join('');
  $('#ribbon').innerHTML = RIBBON[curTab].map(g => `<div class="rg">${g.map(([ic, lab, act, tool]) => `<button class="rb${tool && S.tool === tool ? ' on' : ''}" ${tool ? `data-tool="${tool}"` : `data-act="${act}"`} title="${lab}${tool && KEYS[tool] ? ' (' + KEYS[tool] + ')' : ''}">${svg(ic)}<span>${lab}</span></button>`).join('')}</div>`).join('');
}
const KEYS = { pdfobj: 'D', ink: 'B', eraser: 'X', select: 'V', hand: 'H', text: 'T', edittext: 'E', highlight: 'Y', pen: 'P', rect: 'R', ellipse: 'O', line: 'L', arrow: 'A', whiteout: 'W', note: 'N' };
const needDoc = () => { if (!S.pages.length) { toast('Avval PDF oching yoki bo\'sh hujjat yarating', 1); return false; } return true; };

/* ---------- dialog ---------- */
function dialog({ title, body, actions, onOpen, wide }) {
  return new Promise(res => {
    const m = $('#modal'); $('#mTitle').textContent = title; $('#mBody').innerHTML = body;
    $('.dlg').style.width = wide ? 'min(760px,100%)' : '';
    const act = $('#mAct'); act.innerHTML = '';
    const close = v => { m.hidden = true; document.removeEventListener('keydown', kd, true); res(v); };
    for (const a of actions) {
      const b = document.createElement('button'); b.textContent = a.t; if (a.pri) b.className = 'pri'; if (a.dng) b.className = 'dng';
      b.onclick = async () => { let v = typeof a.v === 'function' ? await a.v() : a.v; if (v === false) return; close(v); };
      act.append(b);
    }
    const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file') { e.preventDefault(); act.querySelector('.pri')?.click(); } };
    document.addEventListener('keydown', kd, true);
    m.hidden = false; onOpen?.($('#mBody'));
    setTimeout(() => ($('#mBody [autofocus]') || $('#mBody input'))?.focus(), 30);
  });
}
const confirmD = (msg, ok = 'Ha', dng) => dialog({ title: 'Tasdiqlang', body: `<p>${esc(msg)}</p>`, actions: [{ t: 'Bekor', v: false }, { t: ok, pri: !dng, dng, v: true }] }).then(v => !!v);
const val = id => $('#' + id)?.value;
const chk = id => !!$('#' + id)?.checked;

/* ---------- UI object (panels) ---------- */
const UI = {
  refresh() { this.props(); this.layers(); this.undoBtns(); this.thumbs(); updDocName(); $('#welcome').hidden = !!S.pages.length; },
  undoBtns() { $('#bUndo').disabled = H.i <= 0; $('#bRedo').disabled = H.i >= H.stack.length - 1; },
  /* thumbs */
  thSel: new Set(),
  thumbs() {
    const box = $('#thumbs'); if (!box) return;
    this.thSel = new Set([...this.thSel].filter(i => i < S.pages.length));
    box.innerHTML = S.pages.map((p, i) => `<div class="th${i === S.cur ? ' cur' : ''}${this.thSel.has(i) ? ' sel' : ''}" draggable="true" data-i="${i}"><canvas></canvas><div class="n">${i + 1}</div><div class="ops"><button data-o="rl" title="Chapga aylantirish">⟲</button><button data-o="rr" title="O'ngga aylantirish">⟳</button><button data-o="dup" title="Nusxa">⧉</button><button data-o="ins" title="Keyin bo'sh sahifa">+</button><button data-o="del" title="O'chirish">✕</button></div></div>`).join('');
    this.thIO?.disconnect();
    this.thIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) this.drawThumb(+e.target.dataset.i); }), { root: $('#lp-thumbs') });
    $$('.th', box).forEach(t => this.thIO.observe(t));
    $('#thsel').textContent = this.thSel.size ? this.thSel.size + ' tanlangan' : S.pages.length + ' sahifa';
  },
  async drawThumb(i) {
    const p = S.pages[i], t = $(`.th[data-i="${i}"] canvas`); if (!p || !t) return;
    const [vw, vh] = vdims(p); const W = 150, s = W / Math.max(vw, vh * 0.8);
    t.width = Math.round(vw * s); t.height = Math.round(vh * s); t.style.width = t.width + 'px';
    const ctx = t.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, t.width, t.height);
    if (p.bg && p.bg.width > 10 && p.bgKey && p.bgKey === p.rendered) ctx.drawImage(p.bg, 0, 0, t.width, t.height);
    else if (p.src) { try { const pg = await S.docs[p.src].pdf.getPage(p.idx + 1); const vp = pg.getViewport({ scale: s, rotation: rotOf(p) }); const prm = { canvasContext: ctx, viewport: vp }; const oc = S.docs[p.src].occ; if (oc) prm.optionalContentConfigPromise = Promise.resolve(oc); await pg.render(prm).promise; } catch (e) { } }
    if (p.fc) ctx.drawImage(p.fc.lowerCanvasEl, 0, 0, t.width, t.height);
    else if (pageObjs(p).length) { const sc = new fabric.StaticCanvas(null, { width: t.width, height: t.height, enableRetinaScaling: false }); sc.setZoom(t.width / vw); await new Promise(r => sc.loadFromJSON(p.json, r)); sc.getObjects().forEach(applyState); sc.renderAll(); ctx.drawImage(sc.lowerCanvasEl, 0, 0); sc.dispose(); }
  },
  _td: new Set(), _tt: 0,
  thumbDirty(p) { this._td.add(p); clearTimeout(this._tt); this._tt = setTimeout(() => { for (const q of this._td) { const i = S.pages.indexOf(q); if (i >= 0) this.drawThumb(i); } this._td.clear(); }, 400); },
  thumbCur() { $$('.th').forEach(t => t.classList.toggle('cur', +t.dataset.i === S.cur)); const c = $(`.th[data-i="${S.cur}"]`); if (c && !$('#lp-thumbs').hidden) { const r = c.getBoundingClientRect(), b = $('#lp-thumbs').getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) c.scrollIntoView({ block: 'nearest' }); } },
  selIdx() { return this.thSel.size ? [...this.thSel].sort((a, b) => a - b) : [S.cur]; },

  /* layers panel */
  _lt: 0, layersSoon() { clearTimeout(this._lt); this._lt = setTimeout(() => this.layers(), 250); },
  layers() {
    const box = $('#lp-layers'); if (!box || box.hidden) return;
    const p = curPage(); const objs = p?.fc ? p.fc.getObjects() : [];
    const [, act] = activeObj(); const actSet = new Set(act ? (act.type === 'activeSelection' ? act.getObjects() : [act]) : []);
    const counts = {}; for (const q of S.pages) for (const o of pageObjs(q)) { const l = o.layer || 'L1'; counts[l] = (counts[l] || 0) + 1; }
    let h = `<div class="lyh"><button class="mini" data-la="add">+ Yangi qatlam</button><button class="mini" data-la="showall">Hammasini ko'rsatish</button></div><div class="hint">Joriy sahifa: ${S.pages.length ? S.cur + 1 : '—'}. Yangi obyektlar <b>${esc(layerOf(S.curLayer).name)}</b> qatlamiga tushadi. Nomini o'zgartirish uchun ikki marta bosing.</div>`;
    const Ls = S.layers.map((L, i) => ({ L, i })).reverse();
    for (const { L, i } of Ls) {
      const mine = objs.filter(o => (o.layer || 'L1') === L.id).slice().reverse();
      h += `<div class="ly${L.id === S.curLayer ? ' cur' : ''}" data-l="${L.id}"><div class="lyr">
        <button class="ic${L.visible ? '' : ' off'}" data-la="vis" title="Ko'rinish">${svg(L.visible ? 'eye' : 'eyeoff')}</button>
        <button class="ic${L.locked ? '' : ' off'}" data-la="lock" title="Qulflash">${svg(L.locked ? 'lock' : 'unlock')}</button>
        <span class="nm" data-la="cur" title="Faol qatlam qilish">${esc(L.name)}${L.under ? ' <small>(fon)</small>' : ''}</span><span class="ct">${counts[L.id] || 0}</span>
        <button class="ic" data-la="up" title="Yuqoriga">${svg('up')}</button><button class="ic" data-la="down" title="Pastga">${svg('down')}</button>
        <button class="ic" data-la="menu" title="Sozlamalar">⋯</button></div>
        ${mine.length ? `<div class="objs">${mine.map(o => `<div class="ob${actSet.has(o) ? ' sel' : ''}" data-u="${o.uid}"><button class="ic${o.hid ? ' off' : ''}" data-oa="vis">${svg(o.hid ? 'eyeoff' : 'eye')}</button><button class="ic${o.lk ? '' : ' off'}" data-oa="lock">${svg(o.lk ? 'lock' : 'unlock')}</button><span class="nm">${esc(objName(o))}</span><span class="k">${esc(KIND_NAMES[o.kind] || o.type)}</span></div>`).join('')}</div>` : ''}</div>`;
    }
    const fl = fileLayers();
    h += `<div class="sec">Fayldagi PDF qatlamlari (OCG)</div>`;
    h += fl.length ? fl.map(l => `<div class="ly" data-fl="${esc(l.id)}"><div class="lyr"><button class="ic${l.visible ? '' : ' off'}" data-fa="vis">${svg(l.visible ? 'eye' : 'eyeoff')}</button><span class="nm">${esc(l.name)}</span><button class="ic" data-fa="del" title="Qatlamni va uning mazmunini o'chirish">${svg('del')}</button></div></div>`).join('') : `<div class="hint">Bu faylda tayyor qatlamlar yo'q.</div>`;
    h += `<label class="chk"><input type="checkbox" id="ocgx" ${S.ocgExport ? 'checked' : ''}> Saqlashda qatlamlarni PDF qatlami (OCG) qilib yozish — Foxit/Acrobat'da yoqib-o'chirsa bo'ladi</label>`;
    box.innerHTML = h;
  },
  layersSel() { const [, act] = activeObj(); const s = new Set(act ? (act.type === 'activeSelection' ? act.getObjects() : [act]).map(o => o.uid) : []); $$('.ob').forEach(e => e.classList.toggle('sel', s.has(e.dataset.u))); },

  /* properties panel */
  props() {
    const box = $('#props'); if (S.tool === 'pdfobj') return propsObj(box); const [p, o] = activeObj();
    if (!o) return this.propsDefault(box);
    const multi = o.type === 'activeSelection'; const list = multi ? o.getObjects() : [o];
    const isT = !multi && (o.type === 'textbox' || o.type === 'i-text');
    const hasStroke = list.some(x => ['rect', 'ellipse', 'line', 'path', 'polyline', 'circle'].includes(x.type) && x.kind !== 'whiteout' && x.kind !== 'redact');
    const hasFill = list.some(x => ['rect', 'ellipse', 'circle'].includes(x.type));
    const b = o.getBoundingRect(true, true); const r = v => Math.round(v * 10) / 10;
    const hex = c => { try { const s = new fabric.Color(c || '#000').toHex(); return '#' + s; } catch (e) { return '#000000'; } };
    let h = `<h3>${multi ? list.length + ' ta obyekt' : esc(KIND_NAMES[o.kind] || o.type)}</h3>`;
    if (!multi) h += `<div class="pr"><span>Nomi</span><input type="text" data-p="lname" value="${esc(o.lname || '')}" placeholder="${esc(objName(o))}"></div>`;
    h += `<div class="pr"><span>Qatlam</span><select data-p="layer">${S.layers.map(L => `<option value="${L.id}" ${L.id === (list[0].layer || 'L1') ? 'selected' : ''}>${esc(L.name)}</option>`).join('')}</select></div>`;
    h += `<div class="pr"><span>X / Y (pt)</span><div class="g2"><input type="number" data-p="x" value="${r(b.left)}"><input type="number" data-p="y" value="${r(b.top)}"></div></div>`;
    h += `<div class="pr"><span>Eni / Bo'yi</span><div class="g2"><input type="number" data-p="w" value="${r(b.width)}"><input type="number" data-p="h" value="${r(b.height)}"></div></div>`;
    if (!multi) h += `<div class="pr"><span>Burchak°</span><input type="number" data-p="angle" value="${r(o.angle || 0)}"></div>`;
    h += `<div class="pr"><span>Shaffoflik</span><input type="range" min="5" max="100" data-p="opacity" value="${Math.round((o.opacity ?? 1) * 100)}"></div>`;
    if (isT) {
      const fam = FONT_FAM[o.fontFamily] || 'Sans';
      h += `<h3>Matn</h3><div class="pr"><span>Shrift</span><select data-p="font">${['Sans', 'Serif', 'Mono'].map(f => `<option ${f === fam ? 'selected' : ''} value="${f}">${{ Sans: 'Sans (Arial)', Serif: 'Serif (Times)', Mono: 'Mono (Courier)' }[f]}</option>`).join('')}</select></div>
      <div class="pr"><span>O'lcham</span><input type="number" min="4" max="400" step="0.5" data-p="fontSize" value="${r(o.fontSize * o.scaleY)}"></div>
      <div class="pr"><span>Rang</span><input type="color" data-p="fill" value="${hex(o.fill)}"></div>
      <div class="g4"><button class="tg${/bold|700/.test(o.fontWeight) ? ' on' : ''}" data-t="bold"><b>B</b></button><button class="tg${o.fontStyle === 'italic' ? ' on' : ''}" data-t="italic"><i>I</i></button><button class="tg${o.underline ? ' on' : ''}" data-t="underline"><u>U</u></button><button class="tg${o.linethrough ? ' on' : ''}" data-t="linethrough"><s>S</s></button></div>
      <div class="g4">${['left', 'center', 'right', 'justify'].map(a => `<button class="tg${o.textAlign === a ? ' on' : ''}" data-al="${a}" title="${a}">${{ left: '⇤', center: '↔', right: '⇥', justify: '☰' }[a]}</button>`).join('')}</div>
      <div class="pr"><span>Qator oralig'i</span><input type="number" step="0.05" min="0.8" max="3" data-p="lineHeight" value="${o.lineHeight}"></div>
      <div class="pr"><span>Fon rangi</span><div class="g2"><input type="color" data-p="backgroundColor" value="${hex(o.backgroundColor || '#ffffff')}"><button class="mini" data-x="nobg">Fonsiz</button></div></div>`;
    }
    if (hasFill) { const f = list.find(x => ['rect', 'ellipse', 'circle'].includes(x.type)).fill; const none = !f || /rgba\(0,\s*0,\s*0,\s*0\)|transparent/.test(f); h += `<h3>Bo'yoq</h3><div class="pr"><span>To'ldirish</span><div class="g2"><input type="color" data-p="fillc" value="${hex(none ? '#ffffff' : f)}"><button class="mini${none ? ' on' : ''}" data-x="nofill">${none ? 'Bo\'sh ✓' : 'Bo\'sh'}</button></div></div>`; }
    if (hasStroke) { const s = list.find(x => x.stroke); h += `<div class="pr"><span>Chiziq rangi</span><input type="color" data-p="stroke" value="${hex(s?.stroke || '#000')}"></div><div class="pr"><span>Qalinlik</span><input type="number" min="0" max="50" step="0.5" data-p="strokeWidth" value="${s?.strokeWidth ?? 1}"></div>`; }
    h += `<h3>Amallar</h3><div class="g2">
      <button class="mini" data-x="dup">Nusxa (Ctrl+D)</button><button class="mini danger" data-x="del">O'chirish (Del)</button>
      <button class="mini" data-x="front">Eng oldinga</button><button class="mini" data-x="back">Eng orqaga</button>
      <button class="mini" data-x="up">Oldinga</button><button class="mini" data-x="down">Orqaga</button>
      ${multi ? '<button class="mini" data-x="group">Guruhlash</button>' : o.type === 'group' ? '<button class="mini" data-x="ungroup">Guruhni ajratish</button>' : ''}
      <button class="mini" data-x="lock">${o.lk ? 'Qulfni ochish' : 'Qulflash'}</button>
      <button class="mini" data-x="allpages">Barcha sahifalarga</button>
      <button class="mini danger wide2" data-x="delsim">Barcha sahifalardan o'chirish (Shift+Del)</button>
      <button class="mini" data-x="center">Markazga</button></div>`;
    if (o.kind === 'edit') h += `<p class="hint">Asl matn: “${esc(o.srcText || '')}”. Asl matn oq bo'yoq bilan yopilgan; yangi matn yuqorida yoziladi.</p>`;
    if (o.kind === 'redact') h += `<p class="hint">Maxfiylash: saqlashda shu sahifa rasmga aylantiriladi, ostidagi matn butunlay yo'qoladi.</p>`;
    box.innerHTML = h;
  },
  propsDefault(box) {
    const p = curPage(); const d = S.def;
    const sw = c => `<button style="background:${c}" data-c="${c}" title="${c}"></button>`;
    const pal = ['#111111', '#d62828', '#f77f00', '#2a9d8f', '#1d4ed8', '#7b2cbf', '#118a3a', '#ffffff'];
    let h = `<h3>Asbob sozlamalari</h3>
      <div class="pr"><span>Chiziq rangi</span><input type="color" data-d="stroke" value="${d.stroke}"></div><div class="sw" data-sw="stroke">${pal.map(sw).join('')}</div>
      <div class="pr"><span>Qalinlik</span><input type="number" min="0.5" max="40" step="0.5" data-d="sw" value="${d.sw}"></div>
      <div class="pr"><span>Qalam</span><input type="number" min="0.5" max="40" step="0.5" data-d="pen" value="${d.pen}"></div>
      <div class="pr"><span>To'ldirish</span><div class="g2"><input type="color" data-d="fill" value="${d.fill || '#ffffff'}"><button class="mini" data-x="dnofill">${d.fill ? 'Bo\'sh' : 'Bo\'sh ✓'}</button></div></div>
      <div class="pr"><span>Highlight</span><input type="color" data-d="hl" value="${d.hl}"></div><div class="sw" data-sw="hl">${['#ffe500', '#7CFC00', '#00e5ff', '#ff6ec7', '#ffa94d'].map(sw).join('')}</div>
      <h3>Matn asbobi</h3>
      <div class="pr"><span>Shrift</span><select data-d="font">${['Sans', 'Serif', 'Mono'].map(f => `<option ${f === d.font ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div class="pr"><span>O'lcham</span><input type="number" min="4" max="200" data-d="size" value="${d.size}"></div>
      <div class="pr"><span>Rang</span><input type="color" data-d="color" value="${d.color}"></div><div class="sw" data-sw="color">${pal.map(sw).join('')}</div>`;
    if (p) {
      const [vw, vh] = vdims(p); const mm = v => Math.round(v / 72 * 25.4);
      h += `<h3>Sahifa ${S.cur + 1}</h3><p class="hint">${Math.round(vw)} × ${Math.round(vh)} pt (${mm(vw)} × ${mm(vh)} mm), burilish ${rotOf(p)}°${p.src ? '' : ', bo\'sh sahifa'}</p>
      <div class="g2"><button class="mini" data-x="prl">⟲ Chapga</button><button class="mini" data-x="prr">⟳ O'ngga</button><button class="mini" data-x="pselall">Hammasini tanlash</button><button class="mini" data-x="pclear">Sahifani tozalash</button></div>`;
    }
    h += `<h3>Tezkor tugmalar</h3><p class="hint">V tanlash · T matn · E tahrir · H qo'l · R/O/L/A shakllar · Y highlight · P qalam · W oq bo'yoq · Del o'chirish · Ctrl+Z/Y · Ctrl+C/V · Ctrl+D nusxa · Ctrl+S saqlash · strelkalar — siljitish</p>`;
    box.innerHTML = h;
  }
};
function objName(o) {
  if (o.lname) return o.lname;
  if (o.text) return o.text.replace(/\s+/g, ' ').slice(0, 30);
  return (KIND_NAMES[o.kind] || o.type);
}

/* ---------- props panel events ---------- */
function eachSel(fn) { const [p, o] = activeObj(); if (!o) return; const list = o.type === 'activeSelection' ? o.getObjects() : [o]; list.forEach(fn); o.setCoords?.(); p.fc.requestRenderAll(); changed(p); }
$('#props').addEventListener('input', e => {
  const t = e.target; const k = t.dataset.p, dk = t.dataset.d;
  if (dk) { S.def[dk] = t.type === 'number' ? +t.value : t.value; if (S.tool === 'pen' || S.tool === 'marker') Tools.set(S.tool); return; }
  if (!k) return; const [p, o] = activeObj(); if (!o) return; const v = t.value;
  if (k === 'x' || k === 'y' || k === 'w' || k === 'h') {
    if (v === '' || isNaN(+v)) return; const b = o.getBoundingRect(true, true);
    if (k === 'x') o.left += +v - b.left; if (k === 'y') o.top += +v - b.top;
    if (k === 'w' && +v > 0) { if (o.type === 'textbox') o.set({ width: Math.max(10, o.width * (+v / b.width)) }); else o.scaleX *= +v / b.width; }
    if (k === 'h' && +v > 0 && o.type !== 'textbox') o.scaleY *= +v / b.height;
    o.setCoords(); p.fc.requestRenderAll(); changed(p); return;
  }
  if (k === 'angle') { o.rotate(+v || 0); o.setCoords(); p.fc.requestRenderAll(); changed(p); return; }
  if (k === 'lname') { o.lname = v; changed(p); UI.layersSoon(); return; }
  if (k === 'layer') { eachSel(x => { x.layer = v; applyState(x); }); sortLayers(p.fc); UI.layers(); return; }
  if (k === 'opacity') return eachSel(x => x.set('opacity', +v / 100));
  if (k === 'font') return eachSel(x => x.set('fontFamily', FONTS[v]));
  if (k === 'fontSize') return eachSel(x => x.set({ fontSize: +v / (x.scaleY || 1) }));
  if (k === 'fillc') return eachSel(x => { if (['rect', 'ellipse', 'circle'].includes(x.type)) x.set('fill', v); });
  if (k === 'stroke') return eachSel(x => { if (x.type !== 'textbox' && x.kind !== 'highlight') x.set('stroke', v); });
  if (k === 'strokeWidth') return eachSel(x => { if (x.type !== 'textbox') x.set('strokeWidth', +v); });
  if (k === 'lineHeight') return eachSel(x => x.set('lineHeight', +v));
  eachSel(x => x.set(k, v));
});
$('#props').addEventListener('change', e => { if (e.target.dataset.p || e.target.dataset.d) { commit(); if (e.target.dataset.d) UI.props(); } });
$('#props').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.c) { const k = b.parentElement.dataset.sw; S.def[k] = b.dataset.c; if (S.tool === 'pen') Tools.set('pen'); UI.props(); return; }
  if (b.dataset.t) { const k = b.dataset.t; eachSel(x => { if (k === 'bold') x.set('fontWeight', /bold|700/.test(x.fontWeight) ? 'normal' : 'bold'); else if (k === 'italic') x.set('fontStyle', x.fontStyle === 'italic' ? 'normal' : 'italic'); else x.set(k, !x[k]); }); commit(); UI.props(); return; }
  if (b.dataset.al) { eachSel(x => x.set('textAlign', b.dataset.al)); commit(); UI.props(); return; }
  const x = b.dataset.x; const [p, o] = activeObj();
  const acts = {
    dup: duplicate, del: delSelected, front: () => zorder('front'), back: () => zorder('back'), up: () => zorder('up'), down: () => zorder('down'), group: groupSel, ungroup: ungroupSel, allpages: copyToAllPages, delsim: edDeleteSimilar,
    lock: () => { eachSel(y => { y.lk = !y.lk; applyState(y); }); p.fc.discardActiveObject(); p.fc.requestRenderAll(); commit(); UI.refresh(); },
    center: () => { const [vw, vh] = vdims(p); o.setPositionByOrigin(new fabric.Point(vw / 2, vh / 2), 'center', 'center'); o.setCoords(); p.fc.requestRenderAll(); changed(p); },
    nobg: () => { eachSel(y => y.set('backgroundColor', '')); commit(); },
    nofill: () => { eachSel(y => { if (['rect', 'ellipse', 'circle'].includes(y.type)) y.set('fill', 'rgba(0,0,0,0)'); }); commit(); UI.props(); },
    dnofill: () => { S.def.fill = S.def.fill ? '' : '#ffffff'; UI.props(); },
    prl: () => rotatePages([S.cur], -90), prr: () => rotatePages([S.cur], 90),
    pselall: () => { const q = curPage(); Tools.set('select'); const objs = q.fc.getObjects().filter(y => y.selectable && y.visible); if (!objs.length) return; q.fc.setActiveObject(new fabric.ActiveSelection(objs, { canvas: q.fc })); q.fc.requestRenderAll(); },
    pclear: async () => { const q = curPage(); if (!q.fc.getObjects().length) return; if (await confirmD('Bu sahifadagi barcha qo\'shilgan obyektlar o\'chirilsinmi?', 'O\'chirish', 1)) { S.mute++; q.fc.clear(); S.mute--; q._done = null; changed(q); commit(); } }
  };
  if (acts[x]) { await acts[x](); if (!['dup', 'del', 'lock', 'group', 'ungroup', 'delsim'].includes(x)) commit(); }
});

/* ---------- layers panel events ---------- */
$('#lp-layers').addEventListener('click', async e => {
  const b = e.target.closest('[data-la],[data-oa],[data-fa],.ob'); if (!b) return;
  const ly = e.target.closest('.ly'); const id = ly?.dataset.l; const L = id && layerOf(id);
  const la = b.dataset.la, oa = b.dataset.oa, fa = b.dataset.fa;
  if (fa) { const fid = ly.dataset.fl; if (fa === 'vis') toggleFileLayer(fid); else if (fa === 'del') { if (await confirmD('Bu qatlam va uning butun mazmuni fayldan o\'chiriladi. Davom etilsinmi?', 'O\'chirish', 1)) { busy('Qatlam o\'chirilmoqda…'); const n = await stripDoc(S.base, 'ocg', [fid]); busy(false); toast(n ? 'Qatlam o\'chirildi' : 'O\'zgarish bo\'lmadi'); UI.layers(); } } return; }
  if (la === 'add') { const n = S.layers.length + 1; const nl = { id: nid('L'), name: 'Qatlam ' + n, visible: true, locked: false }; S.layers.push(nl); S.curLayer = nl.id; commit(); UI.layers(); return; }
  if (la === 'showall') { S.layers.forEach(l => l.visible = true); for (const q of S.pages) q.fc?.getObjects().forEach(o => o.hid = false); refreshAllStates(); commit(); UI.layers(); return; }
  if (la === 'vis') { L.visible = !L.visible; refreshAllStates(); commit(); UI.layers(); return; }
  if (la === 'lock') { L.locked = !L.locked; for (const q of S.pages) q.fc?.discardActiveObject(); refreshAllStates(); commit(); UI.layers(); return; }
  if (la === 'cur') { S.curLayer = id; UI.layers(); return; }
  if (la === 'up' || la === 'down') { const i = S.layers.indexOf(L), j = la === 'up' ? i + 1 : i - 1; if (j < 0 || j >= S.layers.length) return; [S.layers[i], S.layers[j]] = [S.layers[j], S.layers[i]]; refreshAllStates(); commit(); UI.layers(); return; }
  if (la === 'menu') return layerMenu(L);
  if (oa || b.classList.contains('ob')) {
    const row = e.target.closest('.ob'); const p = curPage(); const o = p.fc.getObjects().find(x => x.uid === row.dataset.u); if (!o) return;
    if (oa === 'vis') { o.hid = !o.hid; applyState(o); if (o.hid) p.fc.discardActiveObject(); p.fc.requestRenderAll(); changed(p); commit(); UI.layers(); return; }
    if (oa === 'lock') { o.lk = !o.lk; applyState(o); p.fc.discardActiveObject(); p.fc.requestRenderAll(); changed(p); commit(); UI.layers(); return; }
    if (!o.selectable || !o.visible) { toast('Obyekt yashirin yoki qulflangan', 1); return; }
    Tools.set('select'); p.fc.setActiveObject(o); p.fc.requestRenderAll(); UI.props(); UI.layersSel();
  }
});
$('#lp-layers').addEventListener('dblclick', e => {
  const nm = e.target.closest('.lyr .nm'); if (!nm) return; const L = layerOf(nm.closest('.ly').dataset.l);
  const inp = document.createElement('input'); inp.className = 'lyname'; inp.value = L.name; nm.replaceWith(inp); inp.focus(); inp.select();
  const done = () => { L.name = inp.value.trim() || L.name; commit(); UI.layers(); };
  inp.onblur = done; inp.onkeydown = ev => { if (ev.key === 'Enter') inp.blur(); if (ev.key === 'Escape') { inp.value = L.name; inp.blur(); } };
});
$('#lp-layers').addEventListener('change', e => { if (e.target.id === 'ocgx') S.ocgExport = e.target.checked; });
async function layerMenu(L) {
  const r = await dialog({
    title: 'Qatlam: ' + L.name, body: `<div class="fld"><label>Nomi</label><input id="lyN" value="${esc(L.name)}"></div>
      <label class="chk"><input type="checkbox" id="lyU" ${L.under ? 'checked' : ''}> Asl sahifa mazmuni <b>ostida</b> joylashtirish (fon) — saqlangan PDFda</label>
      <label class="chk"><input type="checkbox" id="lyP" ${L.noprint ? 'checked' : ''}> Saqlanadigan PDFga kiritmaslik (faqat ekranda)</label>
      <p class="note">Qatlamni o'chirsangiz, undagi barcha sahifalardagi obyektlar ham o'chadi.</p>`,
    actions: [{ t: 'Qatlamni o\'chirish', dng: 1, v: 'del' }, { t: 'Bekor', v: null }, { t: 'Saqlash', pri: 1, v: () => ({ n: val('lyN'), u: chk('lyU'), p: chk('lyP') }) }]
  });
  if (!r) return;
  if (r === 'del') {
    if (S.layers.length === 1) { toast('Kamida bitta qatlam bo\'lishi kerak', 1); return; }
    S.mute++; for (const q of S.pages) if (q.fc) { q.fc.discardActiveObject(); q.fc.getObjects().filter(o => (o.layer || 'L1') === L.id).forEach(o => q.fc.remove(o)); q.dirty = true; } S.mute--;
    S.layers = S.layers.filter(x => x !== L); if (S.curLayer === L.id) S.curLayer = S.layers[S.layers.length - 1].id; commit(); UI.refresh(); return;
  }
  L.name = r.n.trim() || L.name; L.under = r.u; L.noprint = r.p; commit(); UI.layers();
}

/* ---------- thumbs events ---------- */
$('#thumbs').addEventListener('click', e => {
  const t = e.target.closest('.th'); if (!t) return; const i = +t.dataset.i; const op = e.target.closest('[data-o]')?.dataset.o;
  if (op) { ({ rl: () => rotatePages([i], -90), rr: () => rotatePages([i], 90), dup: () => duplicatePage(i), ins: () => insertBlank(i + 1), del: async () => { if (await confirmD(`${i + 1}-sahifa o'chirilsinmi?`, 'O\'chirish', 1)) deletePages([i]); } })[op](); return; }
  if (e.ctrlKey || e.metaKey) { UI.thSel.has(i) ? UI.thSel.delete(i) : UI.thSel.add(i); }
  else if (e.shiftKey) { const a = Math.min(S.cur, i), b = Math.max(S.cur, i); for (let k = a; k <= b; k++) UI.thSel.add(k); }
  else UI.thSel.clear();
  $$('.th').forEach(x => x.classList.toggle('sel', UI.thSel.has(+x.dataset.i)));
  $('#thsel').textContent = UI.thSel.size ? UI.thSel.size + ' tanlangan' : S.pages.length + ' sahifa';
  gotoPage(i);
});
let dragI = -1;
$('#thumbs').addEventListener('dragstart', e => { const t = e.target.closest('.th'); dragI = +t.dataset.i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'p' + dragI); });
$('#thumbs').addEventListener('dragover', e => { if (dragI < 0) return; e.preventDefault(); const t = e.target.closest('.th'); $$('.th').forEach(x => x.classList.remove('drop-before', 'drop-after')); if (!t) return; const r = t.getBoundingClientRect(); t.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after'); });
$('#thumbs').addEventListener('drop', e => { if (dragI < 0) return; e.preventDefault(); e.stopPropagation(); const t = e.target.closest('.th'); $$('.th').forEach(x => x.classList.remove('drop-before', 'drop-after')); if (t) { const r = t.getBoundingClientRect(); let to = +t.dataset.i + (e.clientY < r.top + r.height / 2 ? 0 : 1); if (to !== dragI && to !== dragI + 1) movePage(dragI, to); } dragI = -1; });
$('#thumbs').addEventListener('dragend', () => { dragI = -1; $$('.th').forEach(x => x.classList.remove('drop-before', 'drop-after')); });
$('#thRotL').onclick = () => needDoc() && rotatePages(UI.selIdx(), -90);
$('#thRotR').onclick = () => needDoc() && rotatePages(UI.selIdx(), 90);
$('#thDel').onclick = async () => { if (!needDoc()) return; const ix = UI.selIdx(); if (await confirmD(`${ix.length} ta sahifa o'chirilsinmi?`, 'O\'chirish', 1)) { UI.thSel.clear(); deletePages(ix); } };

/* ---------- left tabs ---------- */
function showLeft(k) { $$('.ltabs button').forEach(b => b.classList.toggle('on', b.dataset.l === k)); $$('.lp').forEach(p => p.hidden = p.id !== 'lp-' + k); if (k === 'layers') UI.layers(); if (k === 'thumbs') UI.thumbs(); if (k === 'search') $('#sq').focus(); }
$('.ltabs').onclick = e => { const b = e.target.closest('button'); if (b) showLeft(b.dataset.l); };

/* ---------- search ---------- */
let SR = [];
$('#sform').onsubmit = async e => {
  e.preventDefault(); if (!needDoc()) return; const q = $('#sq').value; if (!q.trim()) return;
  const cs = chk('scase'); const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cs ? 'g' : 'gi');
  SR = []; $('#sres').innerHTML = '<div class="hint">Qidirilmoqda…</div>';
  for (let i = 0; i < S.pages.length; i++) { const p = S.pages[i]; if (!p.src) continue; const items = await lineItems(p); for (const it of items) { if (it.done) continue; re.lastIndex = 0; if (re.test(it.str)) SR.push({ i, it }); } }
  $('#sres').innerHTML = `<div class="hint">${SR.length} ta qatorda topildi</div>` + SR.slice(0, 500).map((r, k) => `<div class="sr" data-k="${k}"><small>${r.i + 1}-sahifa</small><br>${esc(r.it.str).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cs ? 'g' : 'gi'), m => `<b>${m}</b>`)}</div>`).join('');
};
$('#sres').onclick = e => { const d = e.target.closest('.sr'); if (!d) return; const r = SR[+d.dataset.k]; const p = S.pages[r.i]; gotoPage(r.i); const f = document.createElement('div'); f.className = 'flash'; const z = S.zoom; Object.assign(f.style, { left: r.it.x * z + 'px', top: (r.it.y - r.it.fs * 0.95) * z + 'px', width: r.it.w * z + 'px', height: r.it.fs * 1.25 * z + 'px' }); p.el.append(f); setTimeout(() => f.remove(), 1700); f.scrollIntoView({ block: 'center' }); };
$('#sHlAll').onclick = async () => {
  if (!SR.length) { toast('Avval qidiring', 1); return; }
  const q = $('#sq').value, cs = chk('scase');
  busy('Belgilanmoqda…');
  for (const r of SR) { const p = S.pages[r.i]; const it = r.it; const src = cs ? it.str : it.str.toLowerCase(), qq = cs ? q : q.toLowerCase(); const cw = it.w / Math.max(1, it.str.length);
    await withPC(p, c => { let k = src.indexOf(qq); S.mute++; while (k >= 0) { const o = new fabric.Rect({ left: it.x + k * cw, top: it.y - it.fs * 0.85, width: qq.length * cw, height: it.fs * 1.1, fill: S.def.hl, opacity: 0.45, strokeWidth: 0, kind: 'highlight', globalCompositeOperation: 'multiply', layer: S.curLayer, uid: nid('o') }); c.add(o); applyState(o); k = src.indexOf(qq, k + qq.length); } sortLayers(c); S.mute--; }); }
  busy(false); commit(); toast('Topilganlar belgilandi');
};
$('#sRepAll').onclick = async () => {
  if (!SR.length) { toast('Avval qidiring', 1); return; }
  const q = $('#sq').value, rep = $('#srep').value, cs = chk('scase');
  if (!(await confirmD(`${SR.length} ta qatorda “${q}” → “${rep}” almashtirilsinmi? Asl matn oq bo'yoq bilan yopilib, yangisi yoziladi.`, 'Almashtirish'))) return;
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), cs ? 'g' : 'gi');
  for (const r of SR) { const p = S.pages[r.i]; S.mute++; replaceItem(p, r.it, r.it.str.replace(re, rep), false); S.mute--; p.dirty = true; r.it.done = true; UI.thumbDirty(p); }
  commit(); SR = []; $('#sres').innerHTML = '<div class="hint">Almashtirildi.</div>'; toast('Almashtirildi');
};

/* ---------- signature ---------- */
const SIGK = 'pdfm.sigs';
const getSigs = () => { try { return JSON.parse(localStorage.getItem(SIGK) || '[]'); } catch (e) { return []; } };
const setSigs = a => { try { localStorage.setItem(SIGK, JSON.stringify(a.slice(0, 8))); } catch (e) { } };
function trimCanvas(c) { const ctx = c.getContext('2d'); const d = ctx.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < x0) return null; const p = 6; const o = document.createElement('canvas'); o.width = x1 - x0 + p * 2; o.height = y1 - y0 + p * 2; o.getContext('2d').drawImage(c, x0 - p, y0 - p, o.width, o.height, 0, 0, o.width, o.height); return o.toDataURL('image/png'); }
async function signatureDlg() {
  if (!needDoc()) return;
  let mode = 'draw'; let upURL = null;
  const sigs = getSigs();
  const r = await dialog({
    title: 'Imzo qo\'yish', wide: 1, body: `${sigs.length ? `<div class="l" style="font-size:12.5px;color:var(--mut);margin-bottom:6px">Saqlangan imzolar — bosib qo'ying</div><div class="sigs">${sigs.map((s, i) => `<div class="s" data-i="${i}"><img src="${s}" alt="imzo"><button class="x" data-del="${i}" title="O'chirish">×</button></div>`).join('')}</div>` : ''}
      <div class="seg"><button data-m="draw" class="on">Chizish</button><button data-m="type">Yozish</button><button data-m="upload">Rasm yuklash</button></div>
      <div data-pane="draw"><canvas class="pad" id="sPad"></canvas><div class="row" style="margin-top:8px"><div class="fld"><label>Rang</label><input type="color" id="sCol" value="#0b2a8a"></div><div class="fld"><label>Qalinlik</label><input type="number" id="sW" value="2.6" step="0.2" min="1" max="8"></div><div class="fld"><label>&nbsp;</label><button class="mini wide" id="sClr" type="button">Tozalash</button></div></div></div>
      <div data-pane="type" hidden><div class="fld"><label>Ism-familiya</label><input id="sTxt" placeholder="Ism Familiya"></div><div class="row"><div class="fld"><label>Uslub</label><select id="sFont"><option value="Caveat">Caveat</option><option value="Great Vibes">Great Vibes</option><option value="Dancing Script">Dancing Script</option></select></div><div class="fld"><label>Rang</label><input type="color" id="sCol2" value="#0b2a8a"></div></div><canvas id="sPrev" class="prev" width="520" height="120"></canvas></div>
      <div data-pane="upload" hidden><div class="fld"><input type="file" id="sFile" accept="image/*"></div><label class="chk"><input type="checkbox" id="sBg" checked> Oq fonni shaffof qilish</label><canvas id="sUp" class="prev" width="520" height="160"></canvas></div>
      <label class="chk"><input type="checkbox" id="sSave" checked> Imzoni shu brauzerda keyingi safar uchun saqlash</label>`,
    actions: [{ t: 'Bekor', v: null }, { t: 'Qo\'yish', pri: 1, v: () => {
      let url = null;
      if (mode === 'draw') url = trimCanvas($('#sPad'));
      if (mode === 'type') url = trimCanvas($('#sPrev'));
      if (mode === 'upload') url = upURL;
      if (!url) { toast('Imzo bo\'sh', 1); return false; }
      if (chk('sSave')) setSigs([url, ...getSigs().filter(s => s !== url)]);
      return url;
    } }],
    onOpen(b) {
      const pad = $('#sPad'); const fit = () => { const r = pad.getBoundingClientRect(); pad.width = r.width * 2; pad.height = r.height * 2; }; fit();
      const ctx = pad.getContext('2d'); let dn = false, last = null;
      pad.onpointerdown = e => { dn = true; pad.setPointerCapture(e.pointerId); const r = pad.getBoundingClientRect(); last = [(e.clientX - r.left) * 2, (e.clientY - r.top) * 2]; };
      pad.onpointermove = e => { if (!dn) return; const r = pad.getBoundingClientRect(); const p = [(e.clientX - r.left) * 2, (e.clientY - r.top) * 2]; ctx.strokeStyle = $('#sCol').value; ctx.lineWidth = +$('#sW').value * 2 * (e.pressure && e.pointerType === 'pen' ? 0.5 + e.pressure : 1); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...last); const mid = [(last[0] + p[0]) / 2, (last[1] + p[1]) / 2]; ctx.quadraticCurveTo(last[0], last[1], mid[0], mid[1]); ctx.lineTo(...p); ctx.stroke(); last = p; };
      pad.onpointerup = () => dn = false;
      $('#sClr').onclick = () => ctx.clearRect(0, 0, pad.width, pad.height);
      const drawType = async () => { const c = $('#sPrev'), x = c.getContext('2d'); const f = $('#sFont').value; await document.fonts.load(`64px "${f}"`); x.clearRect(0, 0, c.width, c.height); x.fillStyle = $('#sCol2').value; x.font = `64px "${f}"`; x.textBaseline = 'middle'; x.fillText($('#sTxt').value || '', 16, 64); };
      ['sTxt', 'sFont', 'sCol2'].forEach(id => $('#' + id).addEventListener('input', drawType));
      $('#sFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const url = await fileToDataURL(f); const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); if (chk('sBg')) { const d = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { const l = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; if (l > 200) d.data[i + 3] = Math.max(0, 255 - (l - 200) * 5); } x.putImageData(d, 0, 0); } upURL = c.toDataURL('image/png'); const pv = $('#sUp'), px = pv.getContext('2d'); px.clearRect(0, 0, pv.width, pv.height); const s = Math.min(pv.width / c.width, pv.height / c.height); px.drawImage(c, 0, 0, c.width * s, c.height * s); }; im.src = url; };
      b.querySelector('.seg').onclick = e => { const m = e.target.closest('[data-m]'); if (!m) return; mode = m.dataset.m; $$('.seg button', b).forEach(x => x.classList.toggle('on', x === m)); $$('[data-pane]', b).forEach(p => p.hidden = p.dataset.pane !== mode); if (mode === 'draw') fit(); if (mode === 'type') $('#sTxt').focus(); };
      b.querySelector('.sigs')?.addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) { e.stopPropagation(); const a = getSigs(); a.splice(+d.dataset.del, 1); setSigs(a); d.parentElement.remove(); return; } const s = e.target.closest('.s'); if (s) { upURL = getSigs()[+s.dataset.i]; mode = 'upload'; $('#mAct .pri').click(); } });
    }
  });
  if (!r) return;
  const p = curPage(); const o = await placeImage(p, r, 'signature', 0.3); o.scaleToWidth(Math.min(180, vdims(p)[0] * 0.3)); o.setCoords(); p.fc.requestRenderAll(); commit();
}

/* ---------- stamp ---------- */
function stampURL(txt, color, withDate, style) {
  const c = document.createElement('canvas'); const x = c.getContext('2d'); const fs = 56;
  x.font = `bold ${fs}px LSans`; const w1 = x.measureText(txt).width;
  const d = new Date(); const ds = withDate ? `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '';
  x.font = `24px LSans`; const w2 = ds ? x.measureText(ds).width : 0;
  c.width = Math.max(w1, w2) + 60; c.height = ds ? 130 : 96;
  x.strokeStyle = x.fillStyle = color; x.lineWidth = 6;
  const r = style === 'round' ? 40 : 10; x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, r); x.stroke();
  x.lineWidth = 2; x.beginPath(); x.roundRect(12, 12, c.width - 24, c.height - 24, Math.max(4, r - 8)); x.stroke();
  x.font = `bold ${fs}px LSans`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, c.width / 2, ds ? 52 : c.height / 2 + 2);
  if (ds) { x.font = `24px LSans`; x.fillText(ds, c.width / 2, 96); }
  return c.toDataURL('image/png');
}
async function stampDlg() {
  if (!needDoc()) return;
  const pre = [['TASDIQLANDI', '#118a3a'], ['RAD ETILDI', '#c8281f'], ['KO\'RIB CHIQILDI', '#1d4ed8'], ['QORALAMA', '#7a7a7a'], ['MAXFIY', '#c8281f'], ['NUSXA', '#1d4ed8'], ['TO\'LANDI', '#118a3a'], ['SHOSHILINCH', '#f77f00']];
  let pick = 0;
  const r = await dialog({
    title: 'Shtamp', wide: 1, body: `<div class="stamps">${pre.map((s, i) => `<button data-i="${i}" class="${i ? '' : 'on'}"><img src="${stampURL(s[0], s[1], false)}" alt="${s[0]}"></button>`).join('')}</div>
      <div class="row"><div class="fld"><label>O'z matningiz</label><input id="stT" placeholder="Masalan: QABUL QILINDI"></div><div class="fld" style="max-width:110px"><label>Rang</label><input type="color" id="stC" value="#1d4ed8"></div></div>
      <div class="row"><label class="chk"><input type="checkbox" id="stD" checked> Sana va vaqtni qo'shish</label><label class="chk"><input type="checkbox" id="stR"> Yumaloq burchak</label></div>`,
    onOpen(b) { b.querySelector('.stamps').onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; pick = +t.dataset.i; $$('.stamps button').forEach(x => x.classList.toggle('on', x === t)); $('#stT').value = ''; }; },
    actions: [{ t: 'Bekor', v: null }, { t: 'Qo\'yish', pri: 1, v: () => { const own = val('stT').trim(); const [t, c] = own ? [own.toUpperCase(), val('stC')] : pre[pick]; return stampURL(t, c, chk('stD'), chk('stR') ? 'round' : ''); } }]
  });
  if (!r) return; const p = curPage(); const o = await placeImage(p, r, 'stamp', 0.4); o.scaleToWidth(Math.min(200, vdims(p)[0] * 0.35)); o.rotate(-8); o.setCoords(); p.fc.requestRenderAll(); commit();
}

/* ---------- watermark ---------- */
async function watermarkDlg(edit) {
  if (!needDoc()) return;
  let type = 'text', imgURL = null;
  const r = await dialog({
    title: 'Suv belgisi qo\'shish', wide: 1, body: `<div class="seg"><button data-m="text" class="on">Matn</button><button data-m="image">Rasm / logotip</button></div>
      <div data-pane="text"><div class="fld"><label>Matn</label><input id="wT" value="MAXFIY" autofocus></div>
      <div class="row"><div class="fld"><label>Shrift</label><select id="wF"><option>Sans</option><option>Serif</option><option>Mono</option></select></div><div class="fld"><label>O'lcham</label><input type="number" id="wS" value="72" min="6" max="400"></div><div class="fld"><label>Rang</label><input type="color" id="wC" value="#c8281f"></div></div>
      <label class="chk"><input type="checkbox" id="wB" checked> Qalin</label></div>
      <div data-pane="image" hidden><div class="fld"><input type="file" id="wI" accept="image/*"></div><div class="fld"><label>Sahifa enining necha foizi</label><input type="number" id="wIs" value="40" min="5" max="100"></div></div>
      <div class="row"><div class="fld"><label>Shaffoflik: <span id="wOv">25</span>%</label><input type="range" id="wO" min="5" max="100" value="25"></div><div class="fld"><label>Burchak°</label><input type="number" id="wA" value="-45" min="-180" max="180"></div></div>
      <div class="row"><div class="fld"><label>Joylashuv</label><select id="wP"><option value="c">Markazda</option><option value="tile">Takrorlanuvchi (plitka)</option><option value="t">Yuqorida</option><option value="b">Pastda</option><option value="tl">Yuqori chap</option><option value="tr">Yuqori o'ng</option><option value="bl">Pastki chap</option><option value="br">Pastki o'ng</option></select></div>
      <div class="fld"><label>Sahifalar</label><input id="wR" value="hammasi" placeholder="hammasi yoki 1-3,5"></div></div>
      <label class="chk"><input type="checkbox" id="wU"> Asl mazmun ostida (fon sifatida) joylashtirish</label>
      <label class="chk"><input type="checkbox" id="wL" checked> Suv belgisini qulflash (tasodifan surilmasin)</label>
      <p class="note">Suv belgilari alohida <b>“Suv belgisi”</b> qatlamida yaratiladi — Qatlamlar panelida yashirish, qulflash yoki o'chirish mumkin. Saqlangan PDFda ham Foxit/Acrobat qatlami sifatida ko'rinadi.</p>`,
    onOpen(b) {
      b.querySelector('.seg').onclick = e => { const m = e.target.closest('[data-m]'); if (!m) return; type = m.dataset.m; $$('.seg button', b).forEach(x => x.classList.toggle('on', x === m)); $$('[data-pane]', b).forEach(p => p.hidden = p.dataset.pane !== type); };
      $('#wO').oninput = () => $('#wOv').textContent = $('#wO').value;
      $('#wI').onchange = async e => { const f = e.target.files[0]; if (f) imgURL = await normImgURL(await fileToDataURL(f)); };
    },
    actions: [{ t: 'Bekor', v: null }, { t: 'Qo\'shish', pri: 1, v: () => { if (type === 'image' && !imgURL) { toast('Rasm tanlang', 1); return false; } if (type === 'text' && !val('wT').trim()) { toast('Matn kiriting', 1); return false; } return { type, text: val('wT'), font: val('wF'), size: +val('wS'), color: val('wC'), bold: chk('wB'), op: +val('wO') / 100, ang: +val('wA'), pos: val('wP'), range: val('wR'), under: chk('wU'), lock: chk('wL'), img: imgURL, iw: +val('wIs') / 100 }; } }]
  });
  if (!r) return;
  busy('Suv belgisi qo\'shilmoqda…');
  const L = ensureLayer(r.under ? 'Suv belgisi (fon)' : 'Suv belgisi'); if (r.under) L.under = true;
  const wm = nid('w'); const idxs = parseRange(r.range, S.pages.length);
  for (const i of idxs) {
    const p = S.pages[i]; const [vw, vh] = vdims(p);
    await withPC(p, async C => {
    const make = async () => {
      if (r.type === 'text') return new fabric.Textbox(r.text, { fontSize: r.size, fontFamily: FONTS[r.font], fontWeight: r.bold ? 'bold' : 'normal', fill: r.color, opacity: r.op, textAlign: 'center', width: Math.max(50, r.size * r.text.length * 0.62), originX: 'center', originY: 'center', angle: r.ang, kind: 'watermark', wm, layer: L.id, lk: r.lock, lname: 'Suv belgisi: ' + r.text.slice(0, 18) });
      const im = await imgFromURL(r.img); im.scaleToWidth(vw * r.iw); im.set({ originX: 'center', originY: 'center', angle: r.ang, opacity: r.op, kind: 'watermark', wm, layer: L.id, lk: r.lock, lname: 'Suv belgisi (rasm)' }); return im;
    };
    const place = (o, x, y) => { o.set({ left: x, top: y }); o.setCoords(); const ctr = o.getCenterPoint(); o.setPositionByOrigin(ctr, 'center', 'center'); S.mute++; C.add(o); S.mute--; };
    const o = await make(); const b = o.getBoundingRect(true, true); const mx = 24 + b.width / 2, my = 24 + b.height / 2;
    if (r.pos === 'tile') {
      const sx = b.width + 80, sy = b.height + 80; let first = true;
      for (let y = sy / 2; y < vh + sy / 2; y += sy) for (let x = sx / 2 + ((y / sy) % 2 ? sx / 2 : 0) - sx / 2; x < vw + sx / 2; x += sx) { const q = first ? o : await make(); first = false; place(q, x, y); }
    } else {
      const pos = { c: [vw / 2, vh / 2], t: [vw / 2, my], b: [vw / 2, vh - my], tl: [mx, my], tr: [vw - mx, my], bl: [mx, vh - my], br: [vw - mx, vh - my] }[r.pos];
      place(o, ...pos);
    }
    C.getObjects().forEach(applyState); sortLayers(C);
    });
  }
  busy(false); commit(); UI.layers(); toast(`${idxs.length} ta sahifaga suv belgisi qo'shildi`);
}
async function wmListDlg() {
  if (!needDoc()) return;
  const groups = {}; for (const p of S.pages) for (const o of pageObjs(p)) if (o.kind === 'watermark') { const g = groups[o.wm] || (groups[o.wm] = { n: 0, name: o.text || 'Rasm', layer: o.layer, pages: new Set() }); g.n++; g.pages.add(S.pages.indexOf(p) + 1); }
  const ks = Object.keys(groups);
  const body = ks.length ? ks.map(k => `<div class="wml" data-k="${k}"><div><b>${esc(groups[k].name)}</b><br><small>${groups[k].pages.size} ta sahifada, ${groups[k].n} ta obyekt</small></div><button class="mini" data-a="lock">Qulf / Och</button><button class="mini" data-a="hide">Ko'rsat / Yashir</button><button class="mini danger" data-a="del">O'chirish</button></div>`).join('') : '<p class="note">Bu hujjatda hali muharrirda qo\'shilgan suv belgisi yo\'q. Fayldagi tayyor suv belgisini olib tashlash uchun “Fayldagi suv belgisini olib tashlash” tugmasidan foydalaning.</p>';
  await dialog({
    title: 'Suv belgilarini boshqarish', body, actions: [{ t: 'Yopish', pri: 1, v: true }],
    onOpen(b) { b.onclick = async e => { const btn = e.target.closest('[data-a]'); if (!btn) return; const k = btn.closest('.wml').dataset.k; const a = btn.dataset.a;
      for (const p of S.pages) { if (!pageObjs(p).some(o => o.wm === k)) continue; p.fc?.discardActiveObject();
        await withPC(p, C => { const list = C.getObjects().filter(o => o.wm === k); S.mute++; if (a === 'del') list.forEach(o => C.remove(o)); else list.forEach(o => { if (a === 'lock') o.lk = !o.lk; else o.hid = !o.hid; applyState(o); }); S.mute--; }); }
      if (a === 'del') btn.closest('.wml').remove(); commit(); UI.layers(); toast('Bajarildi'); }; }
  });
}
async function wmStripDlg() {
  if (!needDoc()) return;
  const docs = [...new Set(S.pages.map(p => p.src).filter(Boolean))];
  if (!docs.length) { toast('Faylda suv belgisi yo\'q (bo\'sh sahifalar)'); return; }
  const fl = fileLayers().filter(l => /water|wm|suv|belgi|watermark|draft|confidential/i.test(l.name));
  const ok = await dialog({ title: 'Fayldagi suv belgisini olib tashlash', body: `<p class="note">Acrobat, Foxit va boshqa dasturlar qo'shgan standart suv belgilari (Watermark artefaktlari va Watermark izohlari) topilib, sahifa mazmunidan o'chiriladi.</p>${fl.length ? `<label class="chk"><input type="checkbox" id="wsL" checked> Shuningdek “${esc(fl.map(l => l.name).join(', '))}” qatlam(lar)ini ham o'chirish</label>` : ''}<p class="hint">Agar suv belgisi oddiy matn/rasm sifatida chizilgan bo'lsa, uni avtomatik ajratib bo'lmaydi — u holda “Oq bo'yoq” yoki “Matnni tahrirlash” asbobidan foydalaning.</p>`, actions: [{ t: 'Bekor', v: false }, { t: 'Olib tashlash', pri: 1, v: true }] });
  if (!ok) return;
  const withL = fl.length && chk('wsL');
  busy('Suv belgisi qidirilmoqda…'); let n = 0;
  for (const d of docs) n += await stripDoc(d, 'wm');
  if (withL && S.base) n += await stripDoc(S.base, 'ocg', fl.map(l => l.id));
  busy(false); UI.layers();
  toast(n ? `${n} ta suv belgisi elementi olib tashlandi` : 'Standart suv belgisi topilmadi', !n);
}

/* ---------- page numbers / header-footer ---------- */
async function numbersDlg() {
  if (!needDoc()) return;
  const r = await dialog({
    title: 'Sahifa raqamlari va kolontitul', wide: 1, body: `<div class="row"><div class="fld"><label>Format</label><select id="nF"><option value="{n}">1</option><option value="{n} / {N}">1 / 10</option><option value="{n}-sahifa">1-sahifa</option><option value="Sahifa {n} / {N}">Sahifa 1 / 10</option><option value="- {n} -">- 1 -</option><option value="custom">O'z matnim…</option></select></div><div class="fld"><label>Joylashuv</label><select id="nP"><option value="bc">Pastda markazda</option><option value="br">Pastda o'ngda</option><option value="bl">Pastda chapda</option><option value="tc">Tepada markazda</option><option value="tr">Tepada o'ngda</option><option value="tl">Tepada chapda</option></select></div></div>
      <div class="fld" id="nCw" hidden><label>O'z matningiz ({n} — raqam, {N} — jami, {sana} — bugun, {fayl} — nom)</label><input id="nC" value="{fayl} — {n}/{N}"></div>
      <div class="row"><div class="fld"><label>Boshlang'ich raqam</label><input type="number" id="nS" value="1"></div><div class="fld"><label>O'lcham</label><input type="number" id="nZ" value="10"></div><div class="fld"><label>Chetdan (pt)</label><input type="number" id="nM" value="24"></div><div class="fld"><label>Rang</label><input type="color" id="nCol" value="#333333"></div></div>
      <div class="row"><div class="fld"><label>Sahifalar</label><input id="nR" value="hammasi"></div><div class="fld"><label>Shrift</label><select id="nFo"><option>Sans</option><option>Serif</option><option>Mono</option></select></div></div>
      <label class="chk"><input type="checkbox" id="nX" checked> Avval qo'shilgan raqamlarni almashtirish</label>`,
    onOpen() { $('#nF').onchange = () => $('#nCw').hidden = val('nF') !== 'custom'; },
    actions: [{ t: 'Raqamlarni o\'chirish', v: 'del' }, { t: 'Bekor', v: null }, { t: 'Qo\'shish', pri: 1, v: () => ({ f: val('nF') === 'custom' ? val('nC') : val('nF'), pos: val('nP'), s: +val('nS') || 1, z: +val('nZ') || 10, m: +val('nM') || 24, c: val('nCol'), r: val('nR'), fo: val('nFo'), x: chk('nX') }) }]
  });
  if (!r) return;
  const clear = async () => { for (const p of S.pages) if (pageObjs(p).some(o => o.kind === 'pagenum')) await withPC(p, C => { S.mute++; C.getObjects().filter(o => o.kind === 'pagenum').forEach(o => C.remove(o)); S.mute--; }); };
  if (r === 'del') { await clear(); commit(); refreshAllStates(); UI.thumbs(); toast('Raqamlar o\'chirildi'); return; }
  if (r.x) await clear();
  const L = ensureLayer('Sahifa raqamlari'); const idxs = parseRange(r.r, S.pages.length); const N = idxs.length + r.s - 1;
  const d = new Date(); const ds = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  for (const [k, i] of idxs.entries()) {
    const p = S.pages[i]; const [vw, vh] = vdims(p);
    const t = r.f.replace(/\{n\}/g, k + r.s).replace(/\{N\}/g, N).replace(/\{sana\}/g, ds).replace(/\{fayl\}/g, S.name || '');
    const al = r.pos[1] === 'c' ? 'center' : r.pos[1] === 'r' ? 'right' : 'left';
    const w = Math.min(vw - 2 * r.m, Math.max(60, t.length * r.z * 0.7));
    const o = new fabric.Textbox(t, { fontSize: r.z, fontFamily: FONTS[r.fo], fill: r.c, width: w, textAlign: al, kind: 'pagenum', layer: L.id, lname: 'Raqam ' + (k + r.s) });
    o.set({ left: al === 'center' ? (vw - w) / 2 : al === 'right' ? vw - r.m - w : r.m, top: r.pos[0] === 't' ? r.m : vh - r.m - o.height });
    await withPC(p, C => { S.mute++; C.add(o); S.mute--; applyState(o); sortLayers(C); });
  }
  commit(); UI.layers(); toast('Sahifa raqamlari qo\'shildi');
}

/* ---------- forms ---------- */
async function formDlg() {
  if (!needDoc()) return;
  if (!S.base) { toast('Bu hujjatda forma yo\'q', 1); return; }
  busy('Forma o\'qilmoqda…'); let fields = [];
  try {
    const doc = await PL.PDFDocument.load(S.docs[S.base].bytes, { ignoreEncryption: true });
    for (const f of doc.getForm().getFields()) {
      const name = f.getName(); const cur = S.formVals[name];
      if (f instanceof PL.PDFTextField) fields.push({ name, t: 'text', v: cur ?? (f.getText() || ''), multi: f.isMultiline() });
      else if (f instanceof PL.PDFCheckBox) fields.push({ name, t: 'check', v: cur ?? f.isChecked() });
      else if (f instanceof PL.PDFDropdown || f instanceof PL.PDFOptionList) fields.push({ name, t: 'sel', v: cur ?? (f.getSelected()[0] || ''), o: f.getOptions() });
      else if (f instanceof PL.PDFRadioGroup) fields.push({ name, t: 'sel', v: cur ?? (f.getSelected() || ''), o: f.getOptions() });
    }
  } catch (e) { console.warn(e); }
  busy(false);
  if (!fields.length) { await dialog({ title: 'Formani to\'ldirish', body: '<p class="note">Bu PDFda interaktiv forma maydonlari topilmadi. Oddiy (skaner qilingan) blankani to\'ldirish uchun <b>Matn qo\'shish</b>, <b>Belgi ✓</b> va <b>Sana</b> asboblaridan foydalaning.</p>', actions: [{ t: 'Tushunarli', pri: 1, v: 1 }] }); return; }
  const body = `<p class="note">${fields.length} ta maydon. Qiymatlar saqlashda PDF formasiga yoziladi.</p>` + fields.map((f, i) => `<div class="fld"><label>${esc(f.name)}</label>${f.t === 'text' ? (f.multi ? `<textarea data-i="${i}" rows="3">${esc(f.v)}</textarea>` : `<input data-i="${i}" value="${esc(f.v)}">`) : f.t === 'check' ? `<label class="chk"><input type="checkbox" data-i="${i}" ${f.v ? 'checked' : ''}> Belgilangan</label>` : `<select data-i="${i}"><option value=""></option>${f.o.map(o => `<option ${o === f.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`}</div>`).join('') + `<label class="chk"><input type="checkbox" id="fFl" ${S.flatten ? 'checked' : ''}> Saqlashda formani tekislash (maydonlar oddiy matnga aylanadi)</label>`;
  const r = await dialog({ title: 'Formani to\'ldirish', wide: 1, body, actions: [{ t: 'Bekor', v: null }, { t: 'Qo\'llash', pri: 1, v: () => { const o = {}; $$('#mBody [data-i]').forEach(el => { const f = fields[+el.dataset.i]; o[f.name] = el.type === 'checkbox' ? el.checked : el.value; }); return { o, fl: chk('fFl') }; } }] });
  if (!r) return; S.formVals = r.o; S.flatten = r.fl; S.dirty = true; toast('Forma qiymatlari saqlandi — PDF saqlanganda yoziladi');
}

/* ---------- misc dialogs ---------- */
async function insertDlg() {
  if (!needDoc()) return;
  const r = await dialog({ title: 'Bo\'sh sahifa qo\'shish', body: `<div class="row"><div class="fld"><label>O'lcham</label><select id="iS"><option value="same">Joriy sahifadek</option><option value="595.28x841.89">A4</option><option value="419.53x595.28">A5</option><option value="841.89x1190.55">A3</option><option value="612x792">Letter</option><option value="612x1008">Legal</option></select></div><div class="fld"><label>Yo'nalish</label><select id="iO"><option value="p">Kitob (vertikal)</option><option value="l">Albom (gorizontal)</option></select></div></div><div class="row"><div class="fld"><label>Qayerga</label><select id="iW"><option value="after">Joriy sahifadan keyin</option><option value="before">Joriy sahifadan oldin</option><option value="end">Oxiriga</option></select></div><div class="fld"><label>Soni</label><input type="number" id="iN" value="1" min="1" max="200"></div></div>`, actions: [{ t: 'Bekor', v: null }, { t: 'Qo\'shish', pri: 1, v: () => ({ s: val('iS'), o: val('iO'), w: val('iW'), n: +val('iN') || 1 }) }] });
  if (!r) return; let w, h; if (r.s === 'same') [w, h] = vdims(curPage()); else[w, h] = r.s.split('x').map(Number);
  if (r.s !== 'same') { if (r.o === 'l' && h > w || r.o === 'p' && w > h) [w, h] = [h, w]; }
  let at = r.w === 'after' ? S.cur + 1 : r.w === 'before' ? S.cur : S.pages.length;
  syncAll(); for (let k = 0; k < r.n; k++) S.pages.splice(at + k, 0, { id: nid('p'), src: null, idx: 0, baseRot: 0, rot: 0, w, h, json: null });
  buildPages(); commit(); gotoPage(at);
}
async function extractDlg() {
  if (!needDoc()) return;
  const def = UI.thSel.size ? [...UI.thSel].sort((a, b) => a - b).map(i => i + 1).join(',') : String(S.cur + 1);
  const r = await dialog({ title: 'Sahifalarni ajratib olish', body: `<div class="fld"><label>Sahifalar (masalan 1-3,5,8-)</label><input id="eR" value="${def}" autofocus></div><label class="chk"><input type="checkbox" id="eD"> Ajratilgandan keyin hujjatdan o'chirish</label>`, actions: [{ t: 'Bekor', v: null }, { t: 'Yangi PDF qilib saqlash', pri: 1, v: () => ({ r: val('eR'), d: chk('eD') }) }] });
  if (!r) return; const ix = parseRange(r.r, S.pages.length); if (!ix.length) { toast('Sahifa raqamlari noto\'g\'ri', 1); return; }
  await exportPages(ix, `${S.name || 'hujjat'}_sahifalar_${r.r.replace(/[^\d,-]/g, '').slice(0, 20)}.pdf`);
  if (r.d) deletePages(ix);
}
async function splitDlg() {
  if (!needDoc()) return;
  const r = await dialog({ title: 'PDFni bo\'lish', body: `<div class="seg"><button data-m="n" class="on">Har N sahifada</button><button data-m="r">Oraliqlar bo'yicha</button></div><div data-pane="n"><div class="fld"><label>Har nechta sahifadan bitta fayl</label><input type="number" id="spN" value="1" min="1"></div></div><div data-pane="r" hidden><div class="fld"><label>Oraliqlar, nuqtali vergul bilan (1-3; 4-10; 11-)</label><input id="spR" placeholder="1-3; 4-10; 11-"></div></div><p class="hint">Natija ZIP arxiv sifatida saqlanadi.</p>`,
    onOpen(b) { b.querySelector('.seg').onclick = e => { const m = e.target.closest('[data-m]'); if (!m) return; $$('.seg button', b).forEach(x => x.classList.toggle('on', x === m)); $$('[data-pane]', b).forEach(p => p.hidden = p.dataset.pane !== m.dataset.m); b.dataset.m = m.dataset.m; }; },
    actions: [{ t: 'Bekor', v: null }, { t: 'Bo\'lish', pri: 1, v: () => ({ m: $('#mBody').dataset.m || 'n', n: +val('spN') || 1, r: val('spR') }) }] });
  if (!r) return; const g = []; const N = S.pages.length;
  if (r.m === 'n') for (let i = 0; i < N; i += r.n) g.push([...Array(Math.min(r.n, N - i)).keys()].map(k => i + k));
  else for (const part of r.r.split(';')) { const ix = parseRange(part, N); if (ix.length) g.push(ix); }
  if (!g.length) { toast('Oraliq noto\'g\'ri', 1); return; }
  await splitPdf(g);
}
async function pngDlg() {
  if (!needDoc()) return;
  const r = await dialog({ title: 'PDF → PNG rasm', body: `<div class="row"><div class="fld"><label>Sahifalar</label><input id="gR" value="${S.cur + 1}"></div><div class="fld"><label>Sifat</label><select id="gS"><option value="1">72 dpi</option><option value="2" selected>144 dpi</option><option value="3">216 dpi</option><option value="4.17">300 dpi</option></select></div></div><p class="hint">Bir nechta sahifa ZIP arxivda saqlanadi. Hammasi uchun “hammasi” yozing.</p>`, actions: [{ t: 'Bekor', v: null }, { t: 'Saqlash', pri: 1, v: () => ({ r: val('gR'), s: +val('gS') }) }] });
  if (!r) return; const ix = parseRange(r.r, S.pages.length); if (!ix.length) return; pagesToPng(ix, r.s);
}
async function img2pdfDlg(files) {
  if (!files?.length) { $('#fImgs').click(); return; }
  const r = await dialog({ title: 'Rasmlardan PDF', body: `<p class="note">${files.length} ta rasm tanlandi.</p><div class="row"><div class="fld"><label>Sahifa o'lchami</label><select id="mS"><option value="a4">A4 (avto yo'nalish)</option><option value="img">Rasm o'lchamida</option><option value="letter">Letter</option></select></div><div class="fld"><label>Chet (pt)</label><input type="number" id="mM" value="20"></div></div><label class="chk"><input type="checkbox" id="mA" ${S.pages.length ? '' : 'disabled'}> Joriy hujjat oxiriga qo'shish</label>`, actions: [{ t: 'Bekor', v: null }, { t: 'Yaratish', pri: 1, v: () => ({ s: val('mS'), m: +val('mM') || 0, a: chk('mA') }) }] });
  if (!r) return; busy('Rasmlar joylanmoqda…');
  try {
    const add = []; const urls = [];
    for (const f of files) { const url = await normImgURL(await fileToDataURL(f)); const im = await imgFromURL(url); urls.push({ url, w: im.width, h: im.height }); }
    for (const u of urls) {
      let w, h; if (r.s === 'img') { w = u.w * 0.75 + 2 * r.m; h = u.h * 0.75 + 2 * r.m; } else { [w, h] = r.s === 'letter' ? [612, 792] : [595.28, 841.89]; if (u.w > u.h) [w, h] = [h, w]; }
      const s = Math.min((w - 2 * r.m) / u.w, (h - 2 * r.m) / u.h);
      const js = { version: fabric.version, objects: [{ type: 'image', version: fabric.version, originX: 'left', originY: 'top', left: (w - u.w * s) / 2, top: (h - u.h * s) / 2, width: u.w, height: u.h, scaleX: s, scaleY: s, src: u.url, kind: 'image', layer: 'L1', lk: true, lname: 'Sahifa rasmi', uid: nid('o'), opacity: 1, visible: true }] };
      add.push({ id: nid('p'), src: null, idx: 0, baseRot: 0, rot: 0, w, h, json: JSON.stringify(js) });
    }
    if (r.a && S.pages.length) { syncAll(); S.pages.push(...add); buildPages(); commit(); gotoPage(S.pages.length - add.length); }
    else { if (!(await keepOrSave())) { busy(false); return; } resetDoc(); S.name = 'rasmlar'; S.pages = add; await afterOpen(); }
    toast(`${add.length} ta rasm PDFga joylandi (rasmlar qulflangan — Qatlamlar panelida ochish mumkin)`);
  } catch (e) { toast('Rasmni o\'qib bo\'lmadi: ' + e.message, 1); }
  busy(false);
}
async function compressDlg() {
  if (!needDoc()) return;
  const orig = Object.values(S.docs).reduce((a, d) => a + d.bytes.length, 0);
  const r = await dialog({ title: 'PDFni siqish', body: `<p class="note">Asl fayl(lar) hajmi: <b>${(orig / 1048576).toFixed(2)} MB</b></p><div class="seg"><button data-m="s" class="on">Oddiy (sifat saqlanadi)</button><button data-m="h">Kuchli (sahifalar rasmga)</button></div><div data-pane="h" hidden><div class="row"><div class="fld"><label>Aniqlik</label><select id="cD"><option value="1.04">75 dpi (eng kichik)</option><option value="1.39" selected>100 dpi</option><option value="2.08">150 dpi</option></select></div><div class="fld"><label>JPEG sifati</label><select id="cQ"><option value="0.5">Past</option><option value="0.7" selected>O'rta</option><option value="0.85">Yuqori</option></select></div></div><p class="hint">Kuchli siqishda matnni belgilab/qidirib bo'lmaydi.</p></div>`,
    onOpen(b) { b.dataset.m = 's'; b.querySelector('.seg').onclick = e => { const m = e.target.closest('[data-m]'); if (!m) return; $$('.seg button', b).forEach(x => x.classList.toggle('on', x === m)); $$('[data-pane]', b).forEach(p => p.hidden = p.dataset.pane !== m.dataset.m); b.dataset.m = m.dataset.m; }; },
    actions: [{ t: 'Bekor', v: null }, { t: 'Siqish va saqlash', pri: 1, v: () => ({ m: $('#mBody').dataset.m, d: +val('cD'), q: +val('cQ') }) }] });
  if (!r) return; busy('Siqilmoqda…');
  try { const b = await buildPdf(r.m === 'h' ? { rasterAll: true, rasterScale: r.d, jpegQ: r.q, fresh: true, ocg: false } : { fresh: !S.base || undefined }); busy(false); toast(`Yangi hajm: ${(b.length / 1048576).toFixed(2)} MB (${Math.round(b.length / orig * 100)}%)`); await saveFile(outName('_siqilgan'), b); }
  catch (e) { busy(false); toast('Xato: ' + e.message, 1); }
}
async function metaDlg() {
  if (!needDoc()) return; const m = S.meta;
  const docs = Object.values(S.docs);
  const r = await dialog({ title: 'Hujjat xususiyatlari', body: `<div class="fld"><label>Fayl nomi</label><input id="mdN" value="${esc(S.name)}"></div><div class="fld"><label>Sarlavha (Title)</label><input id="mdT" value="${esc(m.title)}"></div><div class="row"><div class="fld"><label>Muallif</label><input id="mdA" value="${esc(m.author)}"></div><div class="fld"><label>Mavzu</label><input id="mdS" value="${esc(m.subject)}"></div></div><div class="fld"><label>Kalit so'zlar</label><input id="mdK" value="${esc(m.keywords)}"></div><p class="hint">${S.pages.length} sahifa · ${docs.length} ta manba fayl · ${(docs.reduce((a, d) => a + d.bytes.length, 0) / 1048576).toFixed(2)} MB</p>`, actions: [{ t: 'Bekor', v: null }, { t: 'Saqlash', pri: 1, v: () => ({ n: val('mdN'), title: val('mdT'), author: val('mdA'), subject: val('mdS'), keywords: val('mdK') }) }] });
  if (!r) return; S.name = r.n.replace(/\.pdf$/i, '').trim() || S.name; delete r.n; S.meta = r; S.dirty = true; updDocName();
}
let DESK = null; (async () => { try { DESK = await window.claude?.use?.('desktop'); } catch (e) { } })();
const EXE_PARTS = [
  { url: '/_blob/5afc8980f98926ed0e845a7a1f50806b', size: 31457380, off: 31, len: 31457280 },
  { url: '/_blob/c7adab995436d76c87c8f3a8024aa603', size: 31457380, off: 31, len: 31457280 },
  { url: '/_blob/9a5ec1baf9eb3ebcf2d5a866c84f5c1f', size: 31457380, off: 31, len: 31457280 },
  { url: '/_blob/4ba885258528cf335681d327e6e3d30f', size: 31457380, off: 31, len: 31457280 },
  { url: '/_blob/886fa59c78cbc766740c052bdf174294', size: 31457380, off: 31, len: 31457280 },
  { url: '/_blob/c36e28ea9bed04ac28de5661732ba0b5', size: 5627812, off: 31, len: 5627712 }];
async function downloadExe() {
  if (!EXE_PARTS.length) { toast('Windows versiyasi hali yuklanmagan', 1); return; }
  const parts = []; let got = 0; const total = EXE_PARTS.reduce((a, p) => a + p.size, 0);
  try {
    for (const p of EXE_PARTS) {
      const r = await fetch(p.url); if (!r.ok) throw new Error('HTTP ' + r.status);
      const rd = r.body.getReader(); const ch = [];
      while (true) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length; busy(`Windows dasturi yuklanmoqda… ${Math.round(got / 1048576)} / ${Math.round(total / 1048576)} MB`); }
      const b = new Blob(ch); parts.push(b.slice(p.off || 0, (p.off || 0) + (p.len || b.size)));
    }
    busy(false); await saveFile('PDF-Muharrir-Windows-v' + APP_VER + '.zip', new Blob(parts, { type: 'application/zip' }));
  } catch (e) { busy(false); toast('Yuklab bo\'lmadi: ' + e.message, 1); }
}
async function installApp() {
  if (window.desktopAPI) { toast('Siz allaqachon kompyuter versiyasidasiz'); return; }
  let st = null; try { st = await DESK?.install?.state?.(); } catch (e) { }
  const r = await dialog({ title: 'Kompyuterga o\'rnatish', body: `<p><b>1-usul — Windows dasturi (.exe)</b> — eng ko'p imkoniyat: Word/Excel/PowerPoint → PDF (Office'ning o'z dvigateli bilan), fayllarni to'g'ridan-to'g'ri ochish/saqlash, chop etish, “Bilan ochish” orqali PDF ochish.</p>
    <ol><li>Quyidagi tugma bilan ZIP arxivni yuklab oling (~${EXE_PARTS.length ? Math.round(EXE_PARTS.reduce((a, p) => a + p.size, 0) / 1048576) : '…'} MB).</li><li>Arxivni istalgan papkaga chiqaring (masalan <code>C:\\PDF Muharrir</code>).</li><li><b>PDF Muharrir.exe</b> ni ishga tushiring. Windows “SmartScreen” ogohlantirsa: “Batafsil” → “Baribir ishga tushirish”.</li></ol>
    <p><b>2-usul — Claude ilovasi orqali</b>: Claude desktop ilovasida shu sahifani ochib “Install as app” ni tanlang.</p>`,
    actions: [{ t: 'Yopish', v: null }, ...(st === 'available' ? [{ t: 'Claude ilovasiga o\'rnatish', v: 'claude' }] : []), { t: 'Windows dasturini yuklab olish', pri: 1, v: 'exe' }] });
  if (r === 'exe') downloadExe();
  if (r === 'claude') try { await DESK.install.request(); } catch (e) { }
}
async function printDoc() {
  if (!needDoc()) return;
  if (!window.desktopAPI) { await dialog({ title: 'Chop etish', body: '<p>Brauzer oynasida to\'g\'ridan-to\'g\'ri chop etish cheklangan. PDFni <b>Saqlash</b> tugmasi bilan saqlab, keyin uni oching va chop eting — yoki Windows dasturidan foydalaning.</p>', actions: [{ t: 'Tushunarli', pri: 1, v: 1 }] }); return; }
  const r = await dialog({ title: 'Chop etish', body: `<div class="row"><div class="fld"><label>Sahifalar</label><input id="prR" value="hammasi"></div><div class="fld"><label>Sifat</label><select id="prQ"><option value="2">Oddiy (144 dpi)</option><option value="4.17" selected>Yuqori (300 dpi)</option></select></div></div>`, actions: [{ t: 'Bekor', v: null }, { t: 'Chop etish', pri: 1, v: () => ({ r: val('prR'), q: +val('prQ') }) }] });
  if (!r) return; const ix = parseRange(r.r, S.pages.length); const urls = [];
  for (const i of ix) { busy(`Tayyorlanmoqda ${urls.length + 1}/${ix.length}`); urls.push((await rasterPage(S.pages[i], r.q, true, 'image/jpeg', 0.92)).url); }
  busy(false); await window.desktopAPI.print(urls);
}
/* desktop integration */
if (window.desktopAPI) {
  document.documentElement.classList.add('desktop');
  $('#fOpen').click = async () => { const r = await window.desktopAPI.openPdf(); if (r) { await openPdf(new File([r.bytes], r.name, { type: 'application/pdf' })); S.path = r.path; } };
  window.desktopAPI.onOpenPath(async p => { const r = await window.desktopAPI.readFile(p); if (/\.pdf$/i.test(r.name)) { await openPdf(new File([r.bytes], r.name, { type: 'application/pdf' })); S.path = r.path; } });
  const _u = updDocName; window.updDocName = () => { _u(); window.desktopAPI.setTitle(document.title); };
}
const APP_VER = '3.2';
function showVer() { const kind = window.desktopAPI ? 'Windows dasturi' : /Android|iPad|Tablet|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1400) ? 'Planshet (veb)' : 'Veb'; $('#verW').textContent = `PDF Muharrir ${APP_VER} · ${kind}`; $('#verS').textContent = 'v' + APP_VER; $('#verS').title = `PDF Muharrir ${APP_VER} — ${kind}`; }
const ZSTEPS = [0.08, 0.1, 0.125, 0.15, 0.2, 0.25, 0.33, 0.4, 0.5, 0.6, 0.67, 0.75, 0.85, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 8];
/* ---------- ribbon actions ---------- */
const ACT = {
  open: () => $('#fOpen').click(), save: savePdf, image: () => needDoc() && $('#fImg').click(), sign: signatureDlg, stamp: stampDlg,
  zin: () => setZoom(ZSTEPS.find(z => z > S.zoom * 1.01) || ZMAX), zout: () => setZoom([...ZSTEPS].reverse().find(z => z < S.zoom * 0.99) || ZMIN), fitw: () => { S.zoomMode = 'fitw'; fitZoom(); }, fitp: () => { S.zoomMode = 'fitp'; fitZoom(); },
  addpage: insertDlg, merge: () => $('#fAdd').click(), duppage: () => needDoc() && duplicatePage(S.cur),
  rotl: () => needDoc() && rotatePages(UI.selIdx(), -90), rotr: () => needDoc() && rotatePages(UI.selIdx(), 90),
  delpage: async () => { if (!needDoc()) return; const ix = UI.selIdx(); if (await confirmD(`${ix.map(i => i + 1).join(', ')}-sahifa(lar) o'chirilsinmi?`, 'O\'chirish', 1)) { UI.thSel.clear(); deletePages(ix); } },
  extract: extractDlg, split: splitDlg, numbers: numbersDlg, wm: watermarkDlg, wmlist: wmListDlg, wmstrip: wmStripDlg,
  layerspanel: () => { document.body.classList.add('showL'); showLeft('layers'); }, form: formDlg,
  flatten: async () => { if (!needDoc()) return; S.flatten = !S.flatten; toast(S.flatten ? 'Saqlashda forma tekislanadi' : 'Forma tekislanmaydi'); },
  print: printDoc, img2pdf: () => img2pdfDlg(), notebook: () => notebookDlg(false), addpaper: () => S.pages.length ? notebookDlg(true) : notebookDlg(false),
  penonly: () => { INK.penOnly = !INK.penOnly; inkSave(); inkBar(); toast(INK.penOnly ? 'Faqat qalam rejimi yoqildi: barmoq varaqlaydi, kaft chizmaydi' : 'Faqat qalam rejimi o\'chirildi'); }, office: officeDlg, png: pngDlg, delall: deleteSimilarAny, theme: cycleTheme, nightpage: toggleNightPage, compress: compressDlg, meta: metaDlg, install: installApp
};
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; curTab = b.dataset.t; buildRibbon(); };
$('#ribbon').onclick = e => { const b = e.target.closest('.rb'); if (!b) return; if (b.dataset.tool) { if (!needDoc()) return; if (b.dataset.tool === 'pdfobj' && !S.pages.some(p => p.src)) { toast('Bu tahlil ochilgan PDF fayl uchun', 1); return; } Tools.set(b.dataset.tool); } else ACT[b.dataset.act]?.(); };
$('#bSave').onclick = savePdf; $('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
$('#bUndo').innerHTML = svg('undo'); $('#bRedo').innerHTML = svg('redo'); $('#bNight').innerHTML = svg('nightpage'); $('#bTheme').onclick = cycleTheme; $('#bNight').onclick = toggleNightPage; applyTheme(); showVer(); $$('#top .ib svg').forEach(s => { s.setAttribute('width', 20); s.setAttribute('height', 20); s.style.cssText = 'stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round'; });
$('#wNote').onclick = () => notebookDlg(false);
$('#wOpen').onclick = () => $('#fOpen').click(); $('#wBlank').onclick = () => newBlank(); $('#wImgs').onclick = () => $('#fImgs').click();
$('#fOpen').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openPdf(f); };
$('#fAdd').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; if (!S.pages.length) openPdf(f[0]).then(() => f.length > 1 && addPdfs(f.slice(1))); else addPdfs(f, S.cur + 1); };
$('#fImg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const p = curPage(); await placeImage(p, await normImgURL(await fileToDataURL(f)), 'image'); commit(); };
$('#fImgs').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) img2pdfDlg(f); };

/* ---------- status bar ---------- */
$('#pPrev').onclick = () => gotoPage(S.cur - 1); $('#pNext').onclick = () => gotoPage(S.cur + 1);
$('#pNum').onchange = () => gotoPage((+$('#pNum').value || 1) - 1);
$('#zIn').onclick = ACT.zin; $('#zOut').onclick = ACT.zout;
const zR = $('#zRange'); zR.oninput = () => { if (!S.pages.length) return; zoomAt(Math.exp(+zR.value)); }; zR.onchange = () => zR.blur();
$('#zSel').onchange = e => { const v = e.target.value; if (v === 'fitw' || v === 'fitp') { S.zoomMode = v; fitZoom(); } else setZoom(+v); };
$('#cols').onclick = e => { const b = e.target.closest('button[data-c]'); if (b && S.pages.length) setCols(+b.dataset.c); else if (b) { S.cols = +b.dataset.c; layoutCols(); try { localStorage.setItem('pdfm.cols', S.cols); } catch (er) { } } };
layoutCols();
$('#tgL').onclick = () => document.body.classList.toggle('showL'); $('#tgR').onclick = () => document.body.classList.toggle('showR');

/* ---------- viewer: scroll tracking, hand tool, wheel zoom, drop ---------- */
const V = $('#viewer');
let scrQ = 0;
V.addEventListener('scroll', () => { if (S.pages.length) refreshHd(); if (!S.pages.length || scrQ) return; scrQ = requestAnimationFrame(() => { scrQ = 0; const y = V.scrollTop + V.clientHeight * 0.35; let lo = 0, hi = S.pages.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S.pages[m].el.offsetTop <= y) lo = m; else hi = m - 1; } if (lo !== S.cur) setCur(lo, true); }); }, { passive: true });
let pan = null;
V.addEventListener('pointerdown', e => { if (S.tool !== 'hand' && e.button !== 1) return; pan = { x: e.clientX, y: e.clientY, l: V.scrollLeft, t: V.scrollTop }; V.setPointerCapture(e.pointerId); e.preventDefault(); }, true);
V.addEventListener('pointermove', e => { if (!pan) return; V.scrollLeft = pan.l - (e.clientX - pan.x); V.scrollTop = pan.t - (e.clientY - pan.y); });
V.addEventListener('pointerup', () => pan = null);
V.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey) || !S.pages.length) return; e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; zoomAt(S.zoom * Math.exp(-Math.max(-60, Math.min(60, dy)) * 0.0045), e.clientX, e.clientY); }, { passive: false });
let dragDepth = 0;
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
V.addEventListener('dragenter', e => { if (!hasFiles(e)) return; dragDepth++; V.classList.add('dragging'); });
V.addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; V.classList.remove('dragging'); } });
V.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
V.addEventListener('drop', async e => {
  if (!hasFiles(e)) return; e.preventDefault(); dragDepth = 0; V.classList.remove('dragging');
  const fs = [...e.dataTransfer.files]; const pdfs = fs.filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)); const ims = fs.filter(f => /^image\//.test(f.type));
  if (pdfs.length) {
    if (!S.pages.length) { await openPdf(pdfs[0]); if (pdfs.length > 1) addPdfs(pdfs.slice(1)); }
    else { const r = await dialog({ title: 'PDF fayl', body: `<p>${esc(pdfs.map(f => f.name).join(', '))}</p>`, actions: [{ t: 'Bekor', v: null }, { t: 'Yangi hujjat sifatida ochish', v: 'open' }, { t: 'Joriy hujjatga qo\'shish', pri: 1, v: 'add' }] }); if (r === 'open') openPdf(pdfs[0]); else if (r === 'add') addPdfs(pdfs, S.cur + 1); }
  } else if (ims.length) {
    if (!S.pages.length) img2pdfDlg(ims);
    else { const tgt = S.pages.find(p => { const r = p.el.getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom; }) || curPage(); const r = tgt.el.getBoundingClientRect(); const at = { x: (e.clientX - r.left) / S.zoom, y: (e.clientY - r.top) / S.zoom }; for (const f of ims) await placeImage(tgt, await normImgURL(await fileToDataURL(f)), 'image', 0.5, at); commit(); }
  }
});
window.addEventListener('resize', () => { if (S.zoomMode === 'fitw' || S.zoomMode === 'fitp') fitZoom(); else layoutCols(); });
window.addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  if (!$('#modal').hidden) return;
  const tag = e.target.tagName; const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable;
  const [p, o] = activeObj(); const editing = o?.isEditing;
  const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
  if (mod && k === 's') { e.preventDefault(); savePdf(); return; }
  if (mod && k === 'o') { e.preventDefault(); $('#fOpen').click(); return; }
  if (typing || editing) return;
  if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (mod && k === 'c') { copySel(); return; }
  if (mod && k === 'v') { if (S.clip) { e.preventDefault(); pasteSel(); } return; }
  if (mod && k === 'd') { e.preventDefault(); duplicate(); return; }
  if (mod && k === 'a' && S.pages.length) { e.preventDefault(); Tools.set('select'); const q = curPage(); const objs = q.fc.getObjects().filter(y => y.selectable && y.visible); if (objs.length) { q.fc.setActiveObject(new fabric.ActiveSelection(objs, { canvas: q.fc })); q.fc.requestRenderAll(); } return; }
  if (mod && (k === '=' || k === '+')) { e.preventDefault(); ACT.zin(); return; }
  if (mod && k === '-') { e.preventDefault(); ACT.zout(); return; }
  if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? ungroupSel() : groupSel(); return; }
  if (mod) return;
  if (S.tool === 'pdfobj' && OBJ.sel.size) { if (k === 'delete' || k === 'backspace') { e.preventDefault(); objDelete(e.shiftKey); return; } if (k === 'escape') { OBJ.sel.clear(); refreshObjLayers(); UI.props(); return; } }
  if ((k === 'delete' || k === 'backspace') && o) { e.preventDefault(); if (e.shiftKey) edDeleteSimilar(); else delSelected(); return; }
  if (k === 'escape') { if (o) { p.fc.discardActiveObject(); p.fc.requestRenderAll(); UI.props(); } Tools.set('select'); return; }
  if (o && k.startsWith('arrow')) { e.preventDefault(); const d = e.shiftKey ? 10 : 1; if (k === 'arrowleft') o.left -= d; if (k === 'arrowright') o.left += d; if (k === 'arrowup') o.top -= d; if (k === 'arrowdown') o.top += d; o.setCoords(); p.fc.requestRenderAll(); changed(p); return; }
  if (!o && S.pages.length && (k === 'pagedown' || k === 'pageup')) { e.preventDefault(); gotoPage(S.cur + (k === 'pagedown' ? 1 : -1)); return; }
  const tmap = { d: 'pdfobj', b: 'ink', x: 'eraser', v: 'select', h: 'hand', t: 'text', e: 'edittext', y: 'highlight', p: 'pen', r: 'rect', o: 'ellipse', l: 'line', a: 'arrow', w: 'whiteout', n: 'note' };
  if (tmap[k] && S.pages.length) { Tools.set(tmap[k]); }
});

/* ---------- boot ---------- */
buildRibbon(); UI.refresh(); Tools.set('select');
Promise.all(['LSans', 'LSerif', 'LMono'].flatMap(f => [`16px ${f}`, `bold 16px ${f}`, `italic 16px ${f}`]).map(s => document.fonts.load(s))).catch(() => { });

/* ---------- PDF objects panel ---------- */
async function propsObj(box) {
  const p = curPage(); const an = p?._an || (p?.src ? await analyzePage(p) : null);
  const cnt = {}; (an?.els || []).forEach(e => { const k = e.k === 'inline' ? 'image' : e.k; cnt[k] = (cnt[k] || 0) + 1; });
  const [sp, sel] = selEls();
  let h = `<h3>PDF obyektlari — ${S.cur + 1}-sahifa</h3><p class="hint">Sahifa mazmuni tahlil qilindi: har bir matn, rasm, vektor shakl, guruh va izoh alohida. Bosing — tanlash, Shift — qo'shish, sudrash — surish, bo'sh joydan sudrash — soha bilan tanlash, matnni ikki marta bosish — tahrirlash. Ostidagi qatlamlar o'zgarmaydi.</p>
    <div class="filt">${['text', 'image', 'path', 'form', 'annot'].map(k => `<label class="chk"><input type="checkbox" data-f="${k}" ${OBJ.filt[k] ? 'checked' : ''}><span class="kd" style="background:${KCOL[k]}"></span>${KN[k]} <small>(${cnt[k] || 0})</small></label>`).join('')}</div>`;
  if (an?.enc) h += `<p class="note">Fayl shifrlangan — obyektlarni o'zgartirib bo'lmaydi.</p>`;
  if (sel.length) {
    const one = sel.length === 1 ? sel[0] : null; const hasRef = sel.some(e => (e.ref && e.k !== 'annot') || e.k === 'annot' || e.wm);
    const W = e => Math.round(e.b[2] - e.b[0]), Hh = e => Math.round(e.b[3] - e.b[1]);
    h += `<h3>Tanlangan: ${sel.length} ta</h3>` + (one ? `<p class="hint"><b>${esc(KN[one.k])}</b>: ${esc(elLabel(one))}<br>${W(one)} × ${Hh(one)} pt${elTags(one).length ? '<br>' + esc(elTags(one).join(' · ')) : ''}</p>` : `<p class="hint">${esc(Object.entries(sel.reduce((a, e) => (a[KN[e.k]] = (a[KN[e.k]] || 0) + 1, a), {})).map(([k, v]) => v + ' ' + k.toLowerCase()).join(', '))}</p>`);
    h += `<button class="bigact" data-ob="delall">${svg('delall')}<span><b>Barcha sahifalardan o'chirish</b><small>Shu elementni har bir sahifada topib o'chiradi · Shift+Del</small></span></button><div class="g2"><button class="mini danger" data-ob="del">Faqat shu sahifadan (Del)</button>
      ${sel.some(e => e.k === 'text') ? '<button class="mini" data-ob="edit">Matnni tahrirlash</button>' : ''}
      ${sel.some(e => e.k !== 'text' && e.k !== 'annot') ? '<button class="mini" data-ob="up">Kattalashtirish +10%</button><button class="mini" data-ob="dn">Kichraytirish −10%</button><button class="mini" data-ob="conv">Erkin obyektga aylantirish</button>' : ''}
      ${one && (one.k === 'image' || one.k === 'inline' || one.k === 'form') ? '<button class="mini" data-ob="save">Rasm sifatida saqlash</button>' : ''}${one && one.k === 'image' ? '<button class="mini" data-ob="repl">Rasmni almashtirish</button>' : ''}</div>
      <p class="hint">Surish: tanlanganni sichqoncha bilan torting (strelkalar ham ishlaydi emas — aniq surish uchun torting).</p>`;
  }
  if (an?.els?.length) {
    const list = an.els.filter(e => OBJ.filt[e.k === 'inline' ? 'image' : e.k]).slice(0, 400);
    h += `<h3>Sahifa tuzilmasi (${an.els.length})</h3><div class="tree">${list.map(e => `<div class="tr${sp === p && OBJ.sel.has(e.id) ? ' sel' : ''}" data-id="${e.id}"><span class="kd" style="background:${KCOL[e.k]}"></span><span class="nm">${esc(elLabel(e))}</span>${elTags(e).length ? `<span class="k">${esc(elTags(e)[0])}</span>` : ''}</div>`).join('')}</div>`;
  } else if (p && !p.src) h += `<p class="note">Bu bo'sh/daftar sahifasi — PDF obyektlari yo'q.</p>`;
  if (S.tool === 'pdfobj') box.innerHTML = h;
}
$('#props').addEventListener('change', e => { const f = e.target.dataset.f; if (!f) return; OBJ.filt[f] = e.target.checked; refreshObjLayers(); });
$('#props').addEventListener('click', async e => {
  const t = e.target.closest('.tr'); if (t) { const p = curPage(); if (OBJ.selPage !== p) { OBJ.sel.clear(); OBJ.selPage = p; } if (!(e.shiftKey || e.ctrlKey)) OBJ.sel.clear(); OBJ.sel.add(+t.dataset.id); drawObjLayer(p); UI.props(); const el = p._an.els[+t.dataset.id]; const r = elViewRect(p, el); const f = document.createElement('div'); f.className = 'flash'; Object.assign(f.style, { left: r[0] * S.zoom + 'px', top: r[1] * S.zoom + 'px', width: Math.max(4, (r[2] - r[0]) * S.zoom) + 'px', height: Math.max(4, (r[3] - r[1]) * S.zoom) + 'px' }); p.el.append(f); setTimeout(() => f.remove(), 1700); f.scrollIntoView({ block: 'nearest' }); return; }
  const b = e.target.closest('[data-ob]'); if (!b) return; const a = b.dataset.ob;
  if (a === 'del') objDelete(false); if (a === 'delall') objDelete(true); if (a === 'edit') objEditText(OBJ.selPage); if (a === 'up') objScale(1.1); if (a === 'dn') objScale(1 / 1.1); if (a === 'save') objSaveImage(); if (a === 'conv') objToEditable();
  if (a === 'repl') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => objReplaceImage(i.files[0]); i.click(); }
});

/* ---------- delete similar (editor objects + entry point) ---------- */
async function deleteSimilarAny() {
  if (!needDoc()) return;
  if (S.tool === 'pdfobj' && OBJ.sel.size) return objDeleteSimilar();
  const [, o] = activeObj(); if (o) return edDeleteSimilar();
  if (S.pages.some(p => p.src)) { if (S.tool !== 'pdfobj') Tools.set('pdfobj'); await dialog({ title: 'Barcha sahifalardan o\'chirish', body: `<p>Sahifada o'chirmoqchi bo'lgan elementni (suv belgisi, logotip, rasm, matn, chiziq…) <b>bosib tanlang</b>, keyin paydo bo'lgan <b>“Barcha sahifalardan”</b> tugmasini bosing.</p><p class="hint">Dastur shu elementni boshqa sahifalardan aniq topib beradi va nechta topilganini ko'rsatadi.</p>`, actions: [{ t: 'Tushunarli', pri: 1, v: 1 }] }); return; }
  toast('Avval elementni tanlang', 1);
}
function fabSig(o) {
  const r = v => Math.round(v || 0);
  const w = r(o.width * (o.scaleX || 1)), h = r(o.height * (o.scaleY || 1));
  let c = o.type + '|' + (o.kind || '') + '|' + w + 'x' + h + '|' + r(o.angle);
  if (o.text != null) c += '|' + o.text;
  if (o.type === 'image') { const src = o.getSrc?.() || o.src || ''; c += '|' + src.length + ':' + src.slice(-64); }
  if (o.path) c += '|' + JSON.stringify(o.path).length;
  return c;
}
async function edDeleteSimilar() {
  const [p, o] = activeObj(); if (!o) { toast('Avval obyektni tanlang', 1); return; }
  const sel = o.type === 'activeSelection' ? o.getObjects() : [o];
  const m = o.type === 'activeSelection' ? o.calcTransformMatrix() : null;
  const ref = sel.map(x => { const c = x.getCenterPoint(); const pt = m ? fabric.util.transformPoint(c, m) : c; return { sig: fabSig(x), wm: x.wm, x: pt.x, y: pt.y }; });
  const tol = Math.max(4, 0.012 * Math.max(...vdims(p)));
  const test = (x, mode) => ref.some(r => (r.wm && x.wm === r.wm) || (fabSig(x) === r.sig && (mode === 'any' || (() => { const c = x.getCenterPoint(); return Math.abs(c.x - r.x) < tol && Math.abs(c.y - r.y) < tol; })())));
  busy('Sahifalar tekshirilmoqda…');
  const cnt = { same: [0, 0], any: [0, 0] };
  for (const q of S.pages) { if (!pageObjs(q).length) continue; await withPC(q, C => { for (const mode of ['same', 'any']) { const n = C.getObjects().filter(x => !x.lk && test(x, mode)).length; if (n) { cnt[mode][0]++; cnt[mode][1] += n; } } }); }
  busy(false);
  const r = await dialog({ title: 'Barcha sahifalardan o\'chirish', body: `<p><b>${esc(objName(sel[0]))}</b>${sel.length > 1 ? ` va yana ${sel.length - 1} ta` : ''}</p>
    <label class="opt"><input type="radio" name="sm" value="same" checked><span><b>Aynan shu joyda turganlari</b> — ${cnt.same[1]} ta obyekt, ${cnt.same[0]} ta sahifada</span></label>
    <label class="opt"><input type="radio" name="sm" value="any"><span><b>Sahifaning istalgan joyidagilari</b> — ${cnt.any[1]} ta obyekt, ${cnt.any[0]} ta sahifada</span></label>`,
    actions: [{ t: 'Bekor', v: null }, { t: 'O\'chirish', dng: 1, v: () => $('input[name=sm]:checked').value }] });
  if (!r) return;
  p.fc.discardActiveObject(); busy('O\'chirilmoqda…'); let n = 0;
  for (const q of S.pages) { if (!pageObjs(q).length) continue; await withPC(q, C => { const list = C.getObjects().filter(x => !x.lk && test(x, r)); S.mute++; list.forEach(x => C.remove(x)); S.mute--; n += list.length; }); }
  busy(false); commit(); UI.refresh(); toast(`${n} ta obyekt o'chirildi`);
}

/* ---------- theme: light / dark / system, and night reading for pages ---------- */
const THEMES = ['auto', 'light', 'dark'];
function applyTheme() {
  const t = localStorage.getItem('pdfm.theme') || 'auto'; const root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  root.classList.toggle('nightpage', localStorage.getItem('pdfm.night') === '1');
  const b = $('#bTheme'); if (b) { b.innerHTML = svg(t === 'dark' ? 'moon' : t === 'light' ? 'sun' : 'auto'); b.title = 'Mavzu: ' + ({ auto: 'tizimga mos', light: 'kunduzgi', dark: 'tungi' })[t] + ' (bosing — almashtirish)'; styleTopIcons(); }
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = '#00463c';
}
function cycleTheme() { const t = localStorage.getItem('pdfm.theme') || 'auto'; const n = THEMES[(THEMES.indexOf(t) + 1) % 3]; localStorage.setItem('pdfm.theme', n); applyTheme(); toast(({ auto: 'Mavzu: tizimga mos', light: 'Kunduzgi rejim', dark: 'Tungi rejim' })[n]); }
function toggleNightPage() { const on = localStorage.getItem('pdfm.night') !== '1'; localStorage.setItem('pdfm.night', on ? '1' : '0'); applyTheme(); toast(on ? 'Sahifalar tungi o\'qish rejimida (faqat ekranda, faylga ta\'sir qilmaydi)' : 'Sahifalar oddiy ko\'rinishda'); }
function styleTopIcons() { $$('#top .ib svg').forEach(s => { s.setAttribute('width', 20); s.setAttribute('height', 20); s.style.cssText = 'stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round'; }); }

/* ---------- Office → PDF ---------- */
async function officeDlg() {
  if (!window.desktopAPI) {
    await dialog({ title: 'Word / Excel / PowerPoint → PDF', body: `<p>Eng yuqori sifatli o'girish uchun kompyuter versiyasi (.exe) Microsoft Office'ning o'z PDF dvigatelidan foydalanadi: shriftlar to'liq joylanadi, rasmlar siqilmaydi, sarlavhalardan xatcho'plar va havolalar saqlanadi. Office bo'lmasa LibreOffice yoki ichki dvigatel ishlatiladi.</p><p class="note">Brauzer versiyasida bu funksiya ishlamaydi — “PDF Muharrir” Windows dasturini o'rnating.</p>`, actions: [{ t: 'Tushunarli', pri: 1, v: 1 }] });
    return;
  }
  const r = await dialog({ title: 'Word / Excel / PowerPoint → PDF', body: `<p class="note">Fayl tanlang (.docx, .doc, .rtf, .odt, .xlsx, .xls, .pptx, .ppt). O'girish Microsoft Office orqali (bo'lsa) eng yuqori sifatda bajariladi.</p>
    <div class="fld"><label>Sifat</label><select id="ofQ"><option value="print">Bosmaxona sifati (rasmlar siqilmaydi, shriftlar to'liq)</option><option value="screen">Kichik hajm (ekran uchun)</option></select></div>
    <label class="chk"><input type="checkbox" id="ofB" checked> Sarlavhalardan xatcho'plar (bookmarks) yaratish</label><label class="chk"><input type="checkbox" id="ofA"> PDF/A (arxiv standarti)</label><label class="chk"><input type="checkbox" id="ofO" checked> O'girilgandan keyin muharrirda ochish</label>`,
    actions: [{ t: 'Bekor', v: null }, { t: 'Fayl tanlash va o\'girish', pri: 1, v: () => ({ q: val('ofQ'), bm: chk('ofB'), pdfa: chk('ofA'), open: chk('ofO') }) }] });
  if (!r) return;
  busy('O\'girilmoqda… (Office ishga tushmoqda)');
  try {
    const res = await window.desktopAPI.officeToPdf(r);
    busy(false); if (!res) return;
    toast(`Tayyor (${res.engine}): ${res.path}`);
    if (r.open) { await openPdf(new File([res.bytes], res.name, { type: 'application/pdf' })); S.path = res.path; }
  } catch (e) { busy(false); toast('O\'girib bo\'lmadi: ' + e.message, 1); }
}
