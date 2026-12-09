# PDF Muharrir — loyiha qoidalari

- Foydalanuvchi bilan o'zbek tilida gaplashiladi; ilovadagi barcha matnlar ham o'zbekcha (lotin).
- Ilova kodi `web/` da, build vositasiz oddiy `<script>` fayllar (modul emas). Kutubxonalar `web/lib/` da, CDN yo'q.
- Har bir o'zgarishda versiyani oshiring: `web/ui.js` → `APP_VER` va `desktop/package.json` → `version`,
  hamda `CHANGELOG.md` ga yozing.
- Chiqarish (release): 1) veb artifact "PDF Muharrir" (`web/` fayllari), 2) `npm run build:win` →
  ZIP'ni "PDF Muharrir — Windows yuklab olish" artifactiga yuklash.
- Sahifa chizish navbati (`RQ` in `core.js`): `RQ.slot()` qaytargan release funksiyasi har doim `finally` da
  chaqirilishi kerak — aks holda butun ko'rinish qotib qoladi.
- Sinov: `npm run serve`, keyin Playwright bilan PDF ochib, tez scroll/zoom qilib, ko'rinib turgan
  sahifalarda `p.bgKey === p.rendered` ekanini tekshiring.
