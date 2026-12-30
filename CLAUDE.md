# arcspace

Gerçek bir ofisin tarayıcıda gezilen 3D hali: Vite + TypeScript + Three.js, arka uç yok. `main`'e gönderilen her commit GitHub Pages'e çıkar: https://rhgod.github.io/arcspace/

## Komutlar
| Komut | İş |
|---|---|
| `npm run dev -- --port 5173 --strictPort` | Yerel sunucu (`.claude/launch.json`: `arcspace`) |
| `node .claude/skills/kod-bakimi/scripts/check.mjs` | Biçim, tip, test, ölü kod, derleme ve gizlilik kontrolü |
| `npx vitest run tests/aim.test.ts` | Tek test dosyası |

Yayın öncesi `kod-bakimi` skill'i çalıştırılır; yayın yalnızca istenince yapılır.

## Kurallar
- **Gizlilik:** repo ve site herkese açık. Fotoğraf, şirket adı/logosu, gerçek ekran içeriği ve kişisel eşya eklenmez. Kişi, kendi isteğiyle ve onayladığı adla eklenir.
- **Kod:** sade; kullanılmayan kod tutulmaz. Yorumlar Türkçe ve nedeni anlatır. Prettier: tek tırnak, 110 sütun.
- **Ölçüler:** metre; x doğu, z güney, kuzeybatı köşe (0,0). Bütün ölçüler `src/layout.ts` içindedir, başka yere sayı yazılmaz.
- **Kapsam:** tek oda. PC öncelikli, telefonda da oynanır.

## Harita
- `src/main.ts` parçaları birleştirir ve kare döngüsünü yürütür.
- Oyuncu: `input.ts` (klavye, fare), `touch.ts`, `player.ts`, `collision.ts` (saf), `view.ts` (POV, 3. şahıs, ekrana yaklaşma).
- Etkileşim: `interactions.ts` (hedefler), `aim.ts` (saf nişan), `world/carrying.ts`, `world/appliances.ts`.
- Konuşma: `speech.ts` (balon, harf zamanı), `voice.ts` (mırıltı; ses dosyası yok, Web Audio ile üretilir).
- Bilgisayar: `desktop/` (giriş, pencereler, uygulamalar).
- Oda: `world/`; `kit.ts` ilkel parçalar, renkler ve yüzeyler, `models.ts` eşyalar, `furniture.ts` yerleşim, `cast.ts` kişiler.
- Görüntü: `picture.ts`, `occlusion.ts`, `quality.ts`, `world/lights.ts`.

## Ekleme yapmak
- **Kişi:** `world/people.ts` → `PEOPLE`: ad, koltuk, ses perdesi, görünüş. Yeni saç, kıyafet, ayakkabı `head.ts`, `body.ts`, `shoes.ts` içine seçenek olur. Kişiyi benzeten saç, sakal, kıyafet ve bir imza parçadır.
- **Söz:** `interactions.ts` → `GREETINGS`. Başka bir yerden konuşturmak için `speech.say(colleague, metin)`.
- **Etkileşim:** `interactions.ts` hedef listesine konum, yarıçap, eylem. Taşınabilir eşya için `PORTABLE` yeter.
- **Masaüstü uygulaması:** `desktop/apps.ts` → `APPS`.
- **Koltuk numarası (1–28):** `seats()` sırası + 1. A 1–8, B 9–14, C 15–18, D 19–28.

## Görsel stil: yarı gerçekçi ve sıcak
- The Sims 4 ayarında, akşamüstü güneşi alan ofis; net görüntü, pürüzsüz kenar. Low poly ve yağlı boya görünümü bırakıldı; bulanıklaştıran filtre kullanılmaz.
- Renk yalnızca `COLOR`'dan. Parlaklık ve doku renge bağlıdır: yeni rengi `FINISHES`'e de yaz.
- Eşyada `box`/`soft`/`slab`/`ball`/`loft`; keskin `block` yalnızca duvar ve çok küçük parça için.
- Yakından bakılan doku metre başına en az 600 piksel. Yeni durağan yüzey `receiveShadow` alır, yoksa güneş duvardan geçip onu parlatır.
- Karakter 1,72 m; diz oturak (0,46), dirsek masa (0,75) hizasında.

## Arayüz
- İpucu eylemi söyler ("Lambayı yak"); yapılamayan iş gösterilmez. `E`, sol tık ve dokunma aynı işi yapar. `Esc` bir adım geri götürür: bilgisayar → oda → menü.
- Kehribar renk yalnızca basılabilen ya da seçili olan için.
- Tuş anlatan her yazının dokunmatik karşılığı olur (`body.touch`); düğmeler en az 44 px. Kısa kenarı 560 px altında bilgisayar bütün ekranı kaplar.

## Performans
- Yaklaşık 570 bin üçgen; en pahalısı 28 kez çizilen sandalye. `Kit` köşeleri paylaştırır, `toNonIndexed` kullanma.
- Gölge yenilemek kareyi en az 1,4 kat pahalı yapar: yalnızca oyuncu görünür ve hareketliyken yenilenir. Odada bir şey değişince `lights.refresh()` çağır.
- Masaüstü açıkken oda çizilmez; arkada görünen bir şey değişirse `roomStale = true` yap.
- `AutoQuality` 50 FPS altında kademe düşürür; telefon `PHONE_LEVEL`'dan başlar.
- `surface` malzemesini tek yüzlü yapma: küçük kazanç için bazı parçalar kaybolur.

## Tarayıcıda denerken
- Geliştirme modunda `window.arcspace` oyunun parçalarını verir (player, view, input, interactions, speech…).
- Gizli sekme saniyede birkaç kare çizer ve fare kilidi alamaz. Kamera kaymasını bitirmek için `arcspace.view.glided = 1`.
- Aynı nedenle kalite kendiliğinden düşer; ölçmeden önce `picture.resize` ile sabitle.
