# TALAŞ · Ustalık defteri

## Oyuncu sözleşmesi

Başlangıçta beş seçenek de kullanılabilir. Seçim kalıcı değildir. Bir modeli yarıda bırakıp diğerine geçmek mümkündür. Her seride yalnız bir sonraki kademe açılır. Kasa, süre, reklam veya başka modeldeki başarı geçiş şartı olamaz. Çizimler özgün, sade, yüksek kontrastlı ve numaralıdır. Aynı işlemi anlatan simge modeller arasında aynı anlamı taşır.

## Bölüm haritası

| Model | Başlangıç | Orta | İleri | Zor | Profesyonel |
|---|---|---|---|---|---|
| Duvar rafı | Tek raf | İkiz raf | Üçlü seri | Dar fire | Beşli seri |
| Kalem kutusu | İlk merkez | İkinci yüz | Asimetrik giriş | Seri delik | Kutu takımı |
| Resim çerçevesi | Kare | Dikdörtgen | Geniş profil | İnce ayar | Galeri |
| Çekmece | Tek göz | Çift göz | Üçlü modül | Dar gövde | Seri dolap |
| Çalışma masası | Temel masa | Sehpa | Yemek masası | Yazı masası | Özel üretim |

Her satırın tekniği bağımsızdır. Yeni bir teknik eklendiğinde kendi sabit kimliği ile kaydedilmeli. Bir üründe birden fazla teknik kullanılırsa yalnız kanıtlanan beceriler ilerler.

## Kılavuz ve zorluk tasarımı

Her deneme önce kılavuzu açar. Tek sayfada parça, referans, işlem ve kontrol gösterilir. Ölçüler bölüm verisinden gelir. Çizimlerin ölçekli olmadığı belirtilir. Oyuncu kendi kararıyla başlatır. Zamanlayıcı yoktur. Sayısal doğrulama bugün üç doğru cevap ister. Yanlış alanda sonuca götüren ipucu gösterilir. Gelecek 3D sürümde kılavuza dönmek tezgâh durumunu korur.

| Kademe | 3D sürümde yardım | Geçiş kanıtı |
|---|---|---|
| Başlangıç | Hayalet parça, oklar, canlı ölçü | Tek işlemi doğru referanstan bitir |
| Orta | İlk örneğin ardından okları kaldır | Aynı sonucu ikinci parçada tekrarla |
| İleri | Yalnız teknik resim ve ölçüm aracı | İki yüzü veya parçayı eşleştir |
| Zor | Hatalı örnek, sınırlı stok | Hatayı bul ve yeniden işlem kararını açıkla |
| Profesyonel | Sipariş föyü, bağımsız plan | Üret, ölç, kuru prova yap ve raporla |

Zorluk güvenlik uyarılarını kaldırmaz. Hata tekrarında parçayı ve referansı göster. Ölçü birimi mm. Alıştırma cevapları matematikseldir. İmalat toleransı gerçek malzeme ve donanıma göre ayrıca belgelenmelidir.

## Örnek · Duvar rafı / Orta

1250 mm stok, iki 550 mm raf, 3 mm iz. Kılavuz ilk panelde rafı, ikincide net parça ve iz tarafını, üçüncüde kalanı gösterir. Oyuncu 1100 mm ürün, 6 mm kayıp ve 144 mm artık hesaplar. 3D hedefte ilk kesimden sonra 697 mm, ikinciden sonra 144 mm stok kalır. Çizgi ortalanırsa net ölçüdeki 1,5 mm farkı göster. Fazla uzun parçayı yeniden kesmeye, kısa parçayı uygun başka iş için ayırmaya izin ver. İki parçayı doğrulamadan seri tamamlanmaz.

## Uygulama sırası ve kabul koşulları

1. Ortak çekirdek. Bölüm verisini tek kaynaktan oku. Kılavuz, sahne, doğrulayıcı ve iş föyü aynı ölçüyü kullansın. Durumlar seçim → kılavuz → plan → uygulama → kontrol → sonuç. Kilitli göreve doğrudan geçişi engelle.
2. Raf. Atölyedeki sabit masa ölçülerini ayrı adaptöre çıkar. Kesim düzlemi, stok bölme ve artık takibi ekle. Her kesimde başlangıç boyu = ürün + iz + kalan. Negatif stok ve çift teslimat engellenir.
3. Kutu. Yerel yüz koordinatları, derinlik stoperi, çap ve iki yüzde eş merkez kontrolü. Kılavuzda referans oku ve kesit. Yanlış yüz, taşan delik ve dipte kalan kavela ayrı geri bildirim üretir.
4. Çerçeve. Dört çıtanın yönü, dış ve iç köşeler, çapraz ölçümü. Eşit çaprazlar tek başına yeterli sayılmaz. Düzlem ve köşe açıları da ölçülür.
5. Çekmece. Örnek ray tanımını ürün teknik verilerinden ayır. Sağ ve sol açıklık, paralellik ve tam hareket testi. Hayali ölçüler gerçek donanım talimatı olarak sunulmaz.
6. Masa. Kayıt ve ayak geometrisini seçilen satırdan türet. Mevcut sabit 80 mm ve 50 mm değerlerini tüm bölümlere uygulama. Kuru prova, gönye, tabla hareketi ve çıktı kontrollerini bağla.
7. Yayın testi. Fare, dokunma ve klavye ile tamamla. 360 px ve 1440 px genişlikte çizimlerle eylem düğmelerini denetle. Gerçek üretim föyü yayımlanmadan önce usta incelemesi ve fiziksel prototip doğrulaması iste.

## Kayıt ve test

Mevcut anahtar talas.akademi.1. Her kimlik için 0–5 arası tamamlanmış bölüm sayısı saklanır. Sıfırda başlangıç açıktır. Örnek {"raf":2,"kutu":1} rafın İleri, kutunun Orta aşamasına erişim verir. Kalan üç model yalnız Başlangıç seviyesindedir. Yeni sürüm plan puanını koruyup uygulama kanıtını ayrı saklamalı. Tekrarda yüksek seviye düşmez. Öğrenme puanı gerçek mesleki yetki belgesi değildir.

Kontrol sayfası 5 başlangıç, her dalda 4 kilit, 25 kılavuz, boş yanıtın reddi, doğru yanıtlar, tekrar ve kayıt yazımını sınar. Elle ayrıca yanlış sayısal cevap, farklı dalda ilerleme, sayfa yenileme, depolama reddi ve Türkçe ondalık virgül denenmeli.
