# Arayüz ve etkileşim

## Değerlendirme (2026-12-29)
| Sorun | Çözüm |
|---|---|
| Neyle ne yapılabileceği görünmüyordu | Ortada nişangâh; kullanılabilir eşyada büyür ve altında `E` ile yapılacak iş yazar |
| Tuş çubuğu hep ekrandaydı | 14 saniye sonra `H` ipucuna küçülür; otururken ve yürürken yalnızca geçerli tuşlar |
| Esc sonrası giriş ekranı baştan başlıyor gibiydi | "Mola verdin" ve "Devam et" |
| Oda kurulurken sayfa boş ve donuktu | "Ofis hazırlanıyor…" yazısı, düğme hazır olunca açılır |
| Fare kilidi gidince bakış neden dönmüyor belli değildi | "Etrafına bakmak için sahneye tıkla" |
| Karakter adı yalnızca seçilince görünüyordu, boş kareler bozuk sanılabilirdi | Ad portrenin üstünde, boş kareler kalktı |
| Fare hızı ayarlanamıyordu | Kartta kaydırıcı; hız ve son karakter hatırlanır |

## Kurallar
- İpucu eylemi söyler: "Lambayı yak". Şu an yapılamayan iş gösterilmez.
- Bir iş hem `E` hem sol tıkla yapılır. `Esc` her zaman bir adım geri götürür: bilgisayar → oda → menü.
- Yer değiştiren kamera 0,55 saniyede kayar; "hareketi azalt" ayarında anında geçer. Kayarken hiçbir eşya seçilemez.
- Renkler: kakao zemin, kehribar yalnızca basılabilen veya seçili olan için.

## Dokunmatik
- `src/touch.ts`: ekranın sol yanında başlayan parmak yürütür (uzağa itince koşar), sağdaki bakışı çevirir, kısa dokunuş dokunulan eşyayı kullanır.
- Son kullanılan araca uyar: parmak değince `body.touch` gelir, fareyle gider. Tuş anlatan her yazının dokunmatik karşılığı olur; düğmeler en az 44 px.
- Kısa kenarı 560 px'ten küçük ekranda bilgisayar masaüstü bütün ekranı, pencereler bütün masaüstünü kaplar. Klavye açılınca görünen alana sığar.

## Yeni etkileşim
`src/interactions.ts` içindeki hedef listesine konum, yarıçap ve eylem ekle. Taşınabilir eşya için `PORTABLE` listesine türünü ve ipucunu yazmak yeter.

## Yeni masaüstü uygulaması
`src/desktop/apps.ts` içindeki `APPS` listesine kayıt ekle: ad, simge, renk, ölçü ve içeriği kuran `render`. Simge, pencere ve görev çubuğu kendiliğinden gelir. Site herkese açık: masaüstüne gerçek şirket verisi konmaz. Notlar yalnızca kullanıcının tarayıcısında durur.
