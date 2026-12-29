# Görsel stil: painterly & cozy

ArcSpace'in her yeni odası, eşyası ve karakteri bu stile uyar. İlk sürümün düz yüzeyli low-poly görünümünün yerini aldı.

**His:** Akşamüstü güneşi alan, elle boyanmış, sıcak ve oyuncaksı bir ofis.

## Kurallar
- **Renk:** Yalnızca `COLOR` (`src/world/kit.ts`). Saf gri, siyah ve beyaz yok; koyular kahveye, açıklar kreme yatar.
- **Biçim:** Eşyada keskin kenar yok: `box` hafif, `soft` belirgin yuvarlatır; `ball` küre, `pill` uzuv, `slab` yuvarlak köşeli levha çizer. `block` yalnızca duvar gibi bitişen büyük yüzeyler içindir.
- **Yüzey:** Her mat malzeme `painted()` ile sarılır (`src/world/paint.ts`). Işıyan yüzeyler `glow()` kullanır.
- **Işık:** Pencereden alçak, turuncu güneş ve soluk hüzmeler; masalarda sarı lamba ışığı ve hale; gölgeler hafif eflatun. Yerde duran eşya `contactShadow`/`furnitureShadows` ile yere basar (`src/world/atmosphere.ts`). Yeni durağan yüzey `receiveShadow` almalı, yoksa güneş duvarın içinden geçip onu parlatır.
- **Karakter:** Yetişkin boyu 1,7 m, yaklaşık dört baş; iri göz, pembe yanak, gülümseyen ağız, atkı. Eşyayla aynı ölçekte: oturak 0,46 m, masa 0,75 m, kafa sandalye sırtlığından dar. Yeni karakter sandalyeye oturduğunda ayağı yere, eli masaya yetişmeli.
- **Süs:** Bitki, halı, lamba, ışık zinciri, tablo, ahşap çıta. Gerçek ofisin yerleşimini ve ölçülerini değiştirmez.
- **Son dokunuş:** `PaintedCanvas` (`src/canvas.ts`) bütün görüntüyü fırça darbesine çevirir. İnce yazı bu filtrede okunmaz; yazıyı HTML arayüzüne koy.

## Performans
Gölgeler yalnızca karakter görünürken, sırayla yenilenir. Hareketli yeni bir nesne gölge düşürecekse `Lights.update()` onun için de çağrılmalı.
