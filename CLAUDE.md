# PDF Muharrir — ish qoidalari

Bu fayl har bir yangi Claude sessiyasida avtomatik o'qiladi. Birinchi bo'lim — foydalanuvchining o'z talabi.

## 1. Foydalanuvchi bilan muloqot (foydalanuvchi talabi)

- Faqat **o'zbek tilida** (lotin) gaplash. Ilovadagi barcha matnlar ham o'zbekcha.
- Har bir yangilanishdan keyin natijani **shu formatda** ber:
  1. Qisqa: nima o'zgardi (1–5 band), oddiy tilda.
  2. Jadval — doim 3 qator:

     | Versiya | Holati | Havola |
     |---|---|---|
     | 🌐 **Veb** | ✅ vX.Y yangilandi / ⏸ o'zgarmadi (vX.Y) | https://claude.ai/artifact/LBvkQFpsfEpyyQLjrPFJHj |
     | 📱 **Planshet** | ✅ / ⏸ | Veb havolaning o'zi |
     | 💻 **Windows (.exe, ZIP)** | ✅ / ⏸ | https://claude.ai/artifact/FMPjycUbBcgLDMvXLQPKdE |

  3. Faqat o'zgargan versiyani qayta yasa; o'zgarmaganiga "⏸ o'zgarmadi" va eski havola.
  4. Yuklab olinadigan fayllar (ZIP/exe va h.k.) — **har doim chiroyli yuklab olish sahifasi** orqali havola bilan
     (artifact, `downloads` + `assets`, katta yashil tugma, progress chizig'i, qadam-baqadam ko'rsatma).
     Namuna: `release/download-page.html`. Chatga oddiy fayl ilovasi qilib yuborma — foydalanuvchida ishlamagan.
  5. Ilova ichidagi versiya raqamini (`APP_VER`, `web/ui.js`) har safar yangilab bor.
- Foydalanuvchi muammoni skrinshot bilan yuborsa: avval sababini topib, oddiy tilda tushuntir, keyin tuzat.
- O'zgarishlarni commit qilib, shu GitHub repoga (`usmonxamro/PDF-Muharrir`) push qil.

## 2. Loyiha tuzilmasi

| Papka | Nima bor |
|---|---|
| `web/` | Ilovaning o'zi. Build vositasiz oddiy `<script>` fayllar (modul emas). Kutubxonalar `web/lib/` da, CDN yo'q. |
| `desktop/` | Windows qobig'i (Electron): `main.js`, `preload.js`, `package.json`, ikonlar. |
| `scripts/build-win.mjs` | `npm install && npm run build:win` → `dist/PDF-Muharrir-Windows-v<versiya>.zip` |
| `release/download-page.html` | Windows yuklab olish sahifasining joriy nusxasi. |

`web/` ichida: `core.js` — holat, sahifalarni chizish, zoom, tarix · `ui.js` — panellar, tugmalar, dialoglar ·
`pdfobj.js` — PDF ichidagi obyektlarni tahlil qilish/o'chirish · `export.js` — saqlash, suv belgisini olib tashlash ·
`ink.js` — qo'lda yozish.

## 3. Versiya va chiqarish (release)

1. Versiyani oshir: `web/ui.js` → `APP_VER`, `desktop/package.json` → `version`, va `CHANGELOG.md` ga yoz.
2. **Veb**: artifact `9b643220-127a-4468-a3ef-db777ba8915e` ("PDF Muharrir") — `web/` dagi o'zgargan fayllarni
   `publish_files` bilan (fayl yo'llari `web/` prefiksisiz: `core.js`, `ui.js`, …). `.pfb` shriftlarni artifact qabul qilmaydi.
3. **Windows**: `npm run build:win` → ZIP 30 MiB (31457280 bayt) bo'laklarga bo'linadi, har bo'lak `ZIP_STORED`
   ichiga `d` nomi bilan o'raladi (ma'lumot 31-baytdan boshlanadi). Bo'laklar `upload_asset` bilan yuklanadi:
   - yuklab olish sahifasi `7438d4cd-5ac7-4018-a5da-8148473bc37d` → `release/download-page.html` dagi `PARTS`, `NAME`, versiya va hajm;
   - asosiy artifactga ham → `web/ui.js` dagi `EXE_PARTS` (ilova ichidagi "Kompyuterga o'rnatish" tugmasi).
4. Commit + push.

## 4. Texnik eslatmalar

- Sahifa chizish navbati (`RQ`, `core.js`): `RQ.slot()` qaytargan release funksiyasi **har doim** `finally` da
  chaqirilishi kerak — aks holda butun ko'rinish oq bo'lib qotib qoladi (v3.1 dagi xato shu edi).
- Katta zoomda ko'rinayotgan qism alohida `canvas.hd` ga to'liq aniqlikda chiziladi; asosiy canvas 6 Mpx bilan cheklangan.
- Yangi hujjat ochishdan oldin `keepOrSave()` chaqiriladi; `resetDoc()` eski hujjatni xotiradan to'liq tozalaydi.
- Sinov: `npm run serve`, keyin Playwright bilan PDF ochib, tez scroll/zoom qilib, ko'rinib turgan sahifalarda
  `p.bgKey === p.rendered` va `RQ.n === 0` ekanini tekshir.
