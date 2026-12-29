# Ofis odası – uygulama planı

**Spec:** `docs/superpowers/specs/2026-12-29-office-room-design.md`
**Stack:** Vite, TypeScript, Three.js, Vitest. Oturum içinde sırayla uygulanır.

- [x] **1. Yerleşim** `src/layout.ts` – ölçüler, masalar, koltuklar, kapılar, çarpışma kutuları. Test: 8/6/4/10 kişi, 3 kapı, her koltuğa başlangıç noktasından yürünebilir.
- [x] **2. Hareket** `src/collision.ts` – `moveCircle`, `clampCamera`, `moveVector`. Test: duvardan geçmez, büyük adımda tünellemez, çapraz hız artmaz, kamera duvar arkasına geçmez.
- [x] **3. Dünya** `src/world/*` – `kit` (parça birleştirici), dokular, oda, mobilya, karakter.
- [x] **4. Oyun döngüsü** `src/input.ts`, `src/main.ts` – iki kamera, pointer lock (yoksa sürükleyerek bakış), odak kaybında tuşları bırakma, WebGL yoksa mesaj.
- [x] **5. Yayın** `.github/workflows/deploy.yml` – test + build + Pages; `base: './'`.

**Dikkat:** odak kaybında takılı tuş; sekme arkadayken büyük dt; dar koridorda sıkışma; pointer lock reddi; WebGL'siz tarayıcı.
