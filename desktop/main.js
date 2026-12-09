const { app, BrowserWindow, ipcMain, dialog, protocol, net, Menu, shell } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), { execFile } = require('child_process'), { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const WEB = path.join(__dirname, 'web');
let win = null; let pendingOpen = null;
const argFile = argv => argv.slice(1).find(a => /\.(pdf|docx?|rtf|odt|xlsx?|pptx?)$/i.test(a) && fs.existsSync(a));

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', (_e, argv) => { const f = argFile(argv); if (win) { if (win.isMinimized()) win.restore(); win.focus(); if (f) win.webContents.send('open-path', f); } });

function createWindow() {
  win = new BrowserWindow({ width: 1440, height: 920, minWidth: 900, minHeight: 600, title: 'PDF Muharrir', backgroundColor: '#00463c', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: false } });
  Menu.setApplicationMenu(null);
  win.loadURL('app://app/index.html');
  win.webContents.on('will-prevent-unload', e => {
    const c = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Chiqish', 'Bekor qilish'], defaultId: 1, cancelId: 1, title: 'PDF Muharrir', message: 'Saqlanmagan o\'zgarishlar bor. Baribir chiqasizmi?' });
    if (c === 0) e.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('before-input-event', (e, i) => { if (i.key === 'F12' && i.type === 'keyDown') win.webContents.toggleDevTools(); });
  win.webContents.on('did-finish-load', () => { const f = pendingOpen || argFile(process.argv); pendingOpen = null; if (f) setTimeout(() => win.webContents.send('open-path', f), 400); });
}
app.whenReady().then(() => {
  protocol.handle('app', req => { const u = new URL(req.url); let p = decodeURIComponent(u.pathname); const f = path.normalize(path.join(WEB, p)); if (!f.startsWith(WEB)) return new Response('no', { status: 403 }); return net.fetch(pathToFileURL(f).toString()); });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
ipcMain.on('set-title', (_e, t) => win && win.setTitle(t));

const read = p => ({ path: p, name: path.basename(p), bytes: new Uint8Array(fs.readFileSync(p)) });
ipcMain.handle('read-file', (_e, p) => read(p));
ipcMain.handle('open-pdf', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'PDF ochish', properties: ['openFile'], filters: [{ name: 'PDF', extensions: ['pdf'] }, { name: 'Barcha fayllar', extensions: ['*'] }] });
  return r.canceled ? null : read(r.filePaths[0]);
});
ipcMain.handle('save-file', async (_e, name, bytes, cur) => {
  const ext = path.extname(name).slice(1).toLowerCase();
  const def = cur ? path.join(path.dirname(cur), name) : path.join(app.getPath('documents'), name);
  const r = await dialog.showSaveDialog(win, { title: 'Saqlash', defaultPath: def, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(bytes)); return r.filePath;
});

/* ---------- Office → PDF ---------- */
const PS = `param($in,$out,$q,$bm,$pdfa)
$ErrorActionPreference='Stop'
$ext=[IO.Path]::GetExtension($in).ToLower()
if (@('.doc','.docx','.docm','.rtf','.odt','.dotx','.txt','.htm','.html') -contains $ext) {
  $w=New-Object -ComObject Word.Application; $w.Visible=$false; $w.DisplayAlerts=0
  try {
    $d=$w.Documents.Open($in,$false,$true,$false)
    $opt=0; if ($q -ne 'print') { $opt=1 }
    $bk=0; if ($bm -eq '1') { $bk=1 }
    $d.ExportAsFixedFormat($out,17,$false,$opt,0,1,1,0,$true,$true,$bk,$true,$true,($pdfa -eq '1'))
    $d.Close(0)
  } finally { $w.Quit() }
} elseif (@('.xls','.xlsx','.xlsm','.ods','.csv') -contains $ext) {
  $x=New-Object -ComObject Excel.Application; $x.Visible=$false; $x.DisplayAlerts=$false
  try { $wb=$x.Workbooks.Open($in,0,$true); $ql=0; if ($q -ne 'print') { $ql=1 }; $wb.ExportAsFixedFormat(0,$out,$ql,$true,$false); $wb.Close($false) } finally { $x.Quit() }
} elseif (@('.ppt','.pptx','.pptm','.odp') -contains $ext) {
  $p=New-Object -ComObject PowerPoint.Application
  try { $pr=$p.Presentations.Open($in,$true,$false,$false); $pr.SaveAs($out,32); $pr.Close() } finally { $p.Quit() }
} else { throw "Qo'llanmaydigan format: $ext" }
`;
const run = (cmd, args, ms = 240000) => new Promise((res, rej) => execFile(cmd, args, { timeout: ms, windowsHide: true }, (err, so, se) => err ? rej(new Error((se || err.message || '').toString().slice(0, 400))) : res(so)));
function findSoffice() {
  const c = ['C:\\Program Files\\LibreOffice\\program\\soffice.exe', 'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe', '/usr/bin/soffice', '/usr/bin/libreoffice', '/Applications/LibreOffice.app/Contents/MacOS/soffice'];
  return c.find(f => fs.existsSync(f));
}
async function docxFallback(inp, out) {
  const w = new BrowserWindow({ show: false, width: 900, height: 1200, webPreferences: { offscreen: false, contextIsolation: true } });
  await w.loadURL('app://app/docx.html');
  const b64 = fs.readFileSync(inp).toString('base64');
  await w.webContents.executeJavaScript(`renderDocx("${b64}")`);
  const pdf = await w.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, margins: { marginType: 'none' }, generateDocumentOutline: true, generateTaggedPDF: true });
  fs.writeFileSync(out, pdf); w.destroy();
}
ipcMain.handle('office-to-pdf', async (_e, o) => {
  const r = await dialog.showOpenDialog(win, { title: 'Office fayl tanlash', properties: ['openFile'], filters: [{ name: 'Office hujjatlar', extensions: ['docx', 'doc', 'rtf', 'odt', 'xlsx', 'xls', 'ods', 'csv', 'pptx', 'ppt', 'odp'] }] });
  if (r.canceled) return null;
  const inp = r.filePaths[0]; const out = inp.replace(/\.[^.\\/]+$/, '') + '.pdf';
  const errs = []; let engine = null;
  if (process.platform === 'win32') {
    const ps1 = path.join(os.tmpdir(), 'pdfm_office.ps1'); fs.writeFileSync(ps1, '\ufeff' + PS, 'utf8');
    try { await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, inp, out, o.q || 'print', o.bm ? '1' : '0', o.pdfa ? '1' : '0']); if (fs.existsSync(out)) engine = 'Microsoft Office'; } catch (e) { errs.push('Office: ' + e.message); }
  }
  if (!engine) { const so = findSoffice(); if (so) { try { const od = path.dirname(out); await run(so, ['--headless', '--convert-to', 'pdf', '--outdir', od, inp]); if (fs.existsSync(out)) engine = 'LibreOffice'; } catch (e) { errs.push('LibreOffice: ' + e.message); } } }
  if (!engine && /\.docx$/i.test(inp)) { try { await docxFallback(inp, out); engine = 'ichki dvigatel'; } catch (e) { errs.push('Ichki: ' + e.message); } }
  if (!engine) throw new Error('O\'girib bo\'lmadi. Microsoft Office yoki LibreOffice o\'rnating. ' + errs.join(' | '));
  return { ...read(out), engine };
});

/* ---------- print ---------- */
ipcMain.handle('print-pages', async (_e, pages) => {
  const w = new BrowserWindow({ show: false, webPreferences: { contextIsolation: true } });
  const html = `<!DOCTYPE html><html><head><style>@page{margin:0}html,body{margin:0}img{display:block;width:100%;page-break-after:always;break-after:page}</style></head><body>${pages.map(p => `<img src="${p}">`).join('')}</body></html>`;
  const f = path.join(os.tmpdir(), 'pdfm_print.html'); fs.writeFileSync(f, html);
  await w.loadFile(f);
  return new Promise(res => w.webContents.print({ silent: false, printBackground: true }, ok => { w.destroy(); res(ok); }));
});
