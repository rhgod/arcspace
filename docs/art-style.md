# Görsel stil: yarı gerçekçi ve sıcak

ArcSpace'in her yeni odası, eşyası ve karakteri bu stile uyar. Low-poly ve ardından gelen "painterly" görünümün yerini aldı.

**His:** The Sims 4 ayarında, akşamüstü güneşi alan gerçek bir ofis. Görüntü net, yüzeyler ve kenarlar pürüzsüz.

## Kurallar
- **Renk:** `COLOR` (`src/world/kit.ts`). Beyaz, gri ve siyah gerçek ofisteki gibi, yalnızca bir tık sıcak; canlı renk kumaş ve aksesuarda.
- **Yüzey:** Parlaklık ve doku renge bağlıdır (`FINISHES`, `src/world/kit.ts`): ahşap damarlı, kumaş dokulu ve mat, metal parlak, ekran cilalı. Yeni renk eklerken hangi yüzey olduğunu da yaz. Doku ince kalır ve uzakta silinir (`src/world/surface.ts`).
- **Biçim:** Eşyada keskin kenar ve görünen köşeli yüzey yok: `box` hafif, `soft` belirgin yuvarlatır; `ball` küre, `pill` uzuv, `slab` yuvarlak köşeli levha, `loft` kesitlerden geçen pürüzsüz gövde çizer. `block` duvar gibi büyük yüzeyler ve klavye tuşu gibi çok küçük parçalar içindir.
- **Resim dokusu:** Yakından bakılan yüzeyde metre başına en az 600 piksel; bulanık doku görüntüyü düşük çözünürlüklü gösterir.
- **Işık:** Pencereden alçak, yumuşak sıcak güneş; masalarda lamba. Odanın kendisi bir kez çekilip çevre ışığı olur (`Lights.captureRoom`). Yerde duran eşya `contactShadow`/`furnitureShadows` ile yere basar. Yeni durağan yüzey `receiveShadow` almalı, yoksa güneş duvarın içinden geçip onu parlatır.
- **Karakter:** 1,72 m, yaklaşık altı baş; doğal vücut, hafif iri baş ve göz, belli belirsiz gülümseme. Diz oturak (0,46 m), dirsek masa (0,75 m) hizasında olmalı.
- **Yeni kişi:** `PEOPLE` listesine (`src/world/people.ts`) ad, koltuk ve görünüş ekle; seçim ekranında ve ofiste kendiliğinden çıkar. Yeni saç, kıyafet veya ayakkabı `head.ts`, `body.ts` ve `shoes.ts` içine bir seçenek olarak girer. Kişiyi benzeten saç, sakal, kıyafet ve bir imza parçadır (ör. yarış arabası terliği).
- **Süs:** Bitki, halı, lamba, ışık zinciri, tablo, ahşap çıta. Gerçek ofisin yerleşimini ve ölçülerini değiştirmez.
- **Son dokunuş:** `Picture` (`src/picture.ts`) köşe gölgesi ve ton eşleme ekler. Görüntüyü yumuşatan veya bozan filtre kullanılmaz.

## Performans
- `AutoQuality` (`src/quality.ts`) tam çözünürlükte başlar, cihaz 50 FPS'in altında kalırsa kademe düşürür. Telefon `PHONE_LEVEL` kademesinden başlar.
- Bütün sahne yaklaşık 550 bin üçgen. Çok tekrarlanan eşya (sandalye 28 kez) en pahalısıdır; ona parça eklerken say.
- Gölgeler yalnızca karakter görünürken, sırayla yenilenir. Hareketli yeni bir nesne gölge düşürecekse `Lights.update()` onun için de çağrılmalı.
