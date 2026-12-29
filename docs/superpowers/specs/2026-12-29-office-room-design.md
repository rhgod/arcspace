# Ofis odası – ilk sürüm tasarımı

**Amaç:** Gerçek ofisin bir odasını tarayıcıda gezmek (görsel stil: [yarı gerçekçi ve sıcak](../../art-style.md)).

**Hedefler:** WASD/Shift + fare, `V` ile POV ↔ 3. şahıs, duvar/mobilya çarpışması, GitHub Pages yayını.
**Sonradan eklenenler:** eşya etkileşimi, masaya oturma ve bilgisayar masaüstü ([arayüz kuralları](../../ui-ux.md)).
**Hedef dışı:** başka odalar, dokunmatik kontrol, mobil optimizasyon.
**Gizlilik:** repo ve site herkese açık. Fotoğraflar, şirket adı/logosu, ekran içerikleri ve kişisel eşyalar eklenmez. Karakterler kişinin kendi isteğiyle ve onayladığı adla, stilize olarak eklenir.

## Yaklaşımlar
1. **Koddan modelleme – seçildi.** Küçük dosya, ölçü düzeltmek kolay, her eşya ayrı nesne.
2. Blender/GLB – daha detaylı, her değişiklikte dışa aktarma ister.
3. Hazır model paketi – hızlı, bu ofise benzemez.

## Yerleşim (metre; x doğu, z güney, kuzeybatı köşe = 0,0; ölçüler tahmin)
- Oda 10,2 × 11,6; alçıpan tavan 2,7, havuz tavan 3,0. Karo modülü 0,6.
- Kuzey: pencereler, bej storlar. Batı: TV ve akustik paneller. Güney: altı buzlu cam bölme + cam kapı.
- Doğu: aynı tip **3 buzlu cam kapı**; kuzey ve ortadakinin içi aydınlık, güneydeki karanlık.
- Masalar: **A 8** (4/4), **B 6** (3/3), **C 4** (2/2), **D 10** (5/5) = 28 kişi. B ve D cama, A ve C güney bölmesine yapışık. Sandalyelerde mont yok.
- Pencere duvarından çıkan, iki yüzü panelli kolon; güney ucunda saksı bitkisi.
