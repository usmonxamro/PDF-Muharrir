// Windows (.exe) build: desktop/ qobig'i + web/ ilova → dist/PDF-Muharrir-Windows-v<versiya>.zip
// Ishga tushirish: npm install && npm run build:win   (Linux/Mac/Windowsda ishlaydi, wine kerak emas)
import { packager } from '@electron/packager';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const app = JSON.parse(fs.readFileSync(path.join(root, 'desktop/package.json'), 'utf8'));
const ver = app.version.replace(/\.0$/, '');
const web = fs.readFileSync(path.join(root, 'web/ui.js'), 'utf8').match(/APP_VER = '([^']+)'/)[1];
if (web !== ver) throw new Error(`Versiya mos emas: desktop/package.json ${app.version}, web/ui.js ${web}`);

const stage = path.join(root, 'dist/stage'), out = path.join(root, 'dist/out');
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
for (const f of ['main.js', 'preload.js', 'package.json', 'icon.ico', 'icon.png']) fs.copyFileSync(path.join(root, 'desktop', f), path.join(stage, f));
fs.cpSync(path.join(root, 'web'), path.join(stage, 'web'), { recursive: true });

const [dir] = await packager({
  dir: stage, out, platform: 'win32', arch: 'x64', electronVersion: pkg.electronVersion,
  name: 'PDF Muharrir', executableName: 'PDF Muharrir', icon: path.join(root, 'desktop/icon.ico'),
  asar: false, overwrite: true, prune: false,
  appVersion: app.version, buildVersion: app.version, appCopyright: 'PDF Muharrir',
  win32metadata: { CompanyName: 'PDF Muharrir', FileDescription: 'PDF Muharrir', ProductName: 'PDF Muharrir', InternalName: 'PDF Muharrir' }
});
const final = path.join(out, 'PDF-Muharrir'); fs.renameSync(dir, final);
fs.writeFileSync(path.join(final, "O'QING.txt"), `PDF Muharrir ${ver} — Windows\r\n\r\n1. "PDF Muharrir.exe" ni ishga tushiring.\r\n2. Ko'k SmartScreen oynasi chiqsa: More info / Подробнее -> Run anyway / Выполнить в любом случае.\r\n3. Ish stoliga yorliq: "PDF Muharrir.exe" ustida o'ng tugma -> Send to -> Desktop.\r\n\r\nYangilash: eski PDF-Muharrir papkasini o'chirib, yangisini o'rniga qo'ying.\r\n`);
const zip = path.join(root, `dist/PDF-Muharrir-Windows-v${ver}.zip`);
execFileSync('zip', ['-qr9', zip, 'PDF-Muharrir'], { cwd: out });
console.log('Tayyor:', zip, (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
