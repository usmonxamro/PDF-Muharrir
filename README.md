# PDF Muharrir

Brauzerda va Windowsda ishlaydigan PDF tahrirlovchi: matn tahrirlash, qatlamlar, suv belgisi,
qo'lda yozish, sahifalar bilan ishlash, formalar, Office → PDF (Windows).

## Tuzilma

| Papka | Nima bor |
|---|---|
| `web/` | Ilovaning o'zi (HTML/CSS/JS + kutubxonalar). Veb versiya ham, Windows versiya ham shuni ishlatadi. |
| `desktop/` | Windows qobig'i (Electron): `main.js`, `preload.js`, ikonlar. |
| `scripts/build-win.mjs` | Windows ZIP (.exe) yig'ish skripti. |

Asosiy fayllar (`web/`): `core.js` — holat, sahifalarni chizish, zoom, tarix · `ui.js` — panellar, tugmalar,
dialoglar · `pdfobj.js` — PDF ichidagi obyektlarni tahlil qilish/o'chirish · `export.js` — saqlash, suv belgisini
olib tashlash · `ink.js` — qo'lda yozish.

## Ishga tushirish

```bash
npm run serve        # http://localhost:8765
```

## Windows build

```bash
npm install
npm run build:win    # dist/PDF-Muharrir-Windows-v<versiya>.zip
```

Versiya ikki joyda turadi va bir xil bo'lishi shart: `web/ui.js` (`APP_VER`) va `desktop/package.json`.

## Havolalar

| Versiya | Havola |
|---|---|
| 🌐 Veb | https://claude.ai/artifact/LBvkQFpsfEpyyQLjrPFJHj |
| 📱 Planshet | Veb havolaning o'zi |
| 💻 Windows (.exe, ZIP) | https://claude.ai/artifact/FMPjycUbBcgLDMvXLQPKdE |

## Versiyalar

Qarang: [CHANGELOG.md](CHANGELOG.md). Claude bilan ishlash qoidalari: [CLAUDE.md](CLAUDE.md).
