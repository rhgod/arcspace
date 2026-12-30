---
name: kod-bakimi
description: arcspace için kod bakımı rutini. Ölü kod temizliği, sadeleştirme, performans ölçümü ve iyileştirmesi, yayın öncesi kontrol. "Kodu temizle", "ölü kod", "bakım yap", "performansı iyileştir", "kasıyor", "yavaş", "FPS düşük" denince ve her "yayına al" isteğinde, yayından önce kullan.
---

# Kod bakımı

İstenen bölümü uygula. Yayın isteniyorsa 1 ve 3 yeterlidir; performans yalnızca istendiğinde ya da çizimi etkileyen bir değişiklik varsa ölçülür.

## 1. Temizlik
1. `node .claude/skills/kod-bakimi/scripts/check.mjs` çalıştır. Biçim, tip, test, kullanılmayan dosya/paket/export, derleme ve gizli kelime kontrolünü tek seferde yapar.
2. Aracın göremediklerine `git diff` üzerinden gözle bak:
   - yazılan ama okunmayan alan, `userData` ve sınıf adı,
   - artık hep aynı değeri alan parametre, hiç gerçekleşmeyen koşul (`?.`, `!`),
   - eşi kalmamış CSS kuralı, tekrarlanan sabit, eskiyen yorum.
3. Sil ve betiği yeniden çalıştır. Davranışı değiştirecek bir şey bulursan silmek yerine kullanıcıya söyle: temizlik, oyunun yaptığını değiştirmemeli.
4. Kural, harita veya ölçü değiştiyse `CLAUDE.md`'yi güncelle. Yeni belge açma; tek dosya kalsın.

## 2. Performans
Tahminle iyileştirme yapma: makul görünen değişikliklerin çoğu ya ölçülemeyecek kadar az kazandırır ya da görüntüyü bozar.

1. `arcspace` sunucusunu aç, 1600×900 boyutunda sayfayı yükle ve hazır olmasını bekle.
2. `scripts/measure.js` içeriğini tarayıcı konsolunda çalıştır. `frameMs` ve `shadowFrameMs` ortanca süreler, `calls` çizim çağrısı, `topTriangles` en pahalı eşyalardır. Betik oyun döngüsünü durdurur; yeniden ölçmeden önce sayfayı yenile.
3. Tek bir şeyi değiştir, yenile, yeniden ölç. Süreler oynar: farka güvenmeden önce iki kez ölç, %5'ten küçük farkı kazanç sayma.
4. Çizimi etkileyen değişiklikte önceki ve sonraki ekran görüntüsünü karşılaştır. Görüntü bozuluyorsa kazancı ne olursa olsun geri al; netlik bu projede hızdan önce gelir.
5. Önce boşa yapılan işi ara (görünmeyen, değişmeyen ya da aynı kalan bir şeyin yeniden çizilmesi), sonra işi ucuzlat.

Kullanıcıya önceki ve sonraki sayıları, denenip bırakılanları da söyle. Bunlar bu bilgisayarın değerleridir, başka cihaz için FPS sözü verme.

## 3. Yayın
Yalnızca kullanıcı istediğinde.

1. Kontrol betiği temiz olmalı. Değişen özelliği tarayıcıda bir kez kullan, konsolda hata olmadığına bak.
2. Commit at ve `main`'e gönder. Windows'ta sertifika hatası çıkarsa: `git -c http.sslBackend=schannel push`.
3. `gh run watch <id> --exit-status` ile yayını bekle.
4. Canlı sayfayı `?v=<commit>` ekiyle aç: yüklenen `assets/index-*.js` adı `dist/assets` ile aynı olmalı ve ofise girilebilmeli. Ad farklıysa eski sürüm görünüyordur.
