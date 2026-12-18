# Bekobod Avenue — interaktiv 3D turar-joy majmuasi

Sayt ochilganda bulutlar orasidan majmuaga tushiladi va jonli 3D model chiqadi.
Majmua → bino → qavat → xonadon → xonalar ichi tartibida ko'riladi.

| Fayl / papka | Vazifasi |
|---|---|
| `index.html` | 3D majmua (asosiy sahifa): bino va qavat tanlash, A blok xonadonlari, qavat rejalari, xonalar ichi, "Loyiha haqida", ariza formasi |
| `sayohat.html` | Kinematik sayohat (loyiha animatsiyalari asosida) |
| `assets/model/` | Majmuaning 3D modeli (`site.glb`, meshopt bilan siqilgan) |
| `assets/plans/` | A blok xonadon katalogi (`units.json`), 3D rejalar, qavat rejalari |
| `assets/rooms/` | Xonalarning ichki ko'rinishlari (`rooms.json` + rasmlar) |
| `assets/img`, `assets/scn`, `assets/vid` | Galereya, sayohat va infratuzilma rasm/videolari |
| `vendor/three/` | three.js r160 |

## Sozlash
`index.html` ichidagi `PROJECT` bo'limida nom, telefon, manzil, ish vaqti va `leadEndpoint` (Telegram bot / CRM manzili) yoziladi.

## Ishga tushirish
Statik sayt — GitHub Pages yoki istalgan statik hostingda ishlaydi. Lokal: `python3 -m http.server`.
