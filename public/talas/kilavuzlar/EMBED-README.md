# TALAŞ — Bağımsız 3B Atölye Kılavuzları (GitHub Web Sitesi Entegrasyonu)

Bu `kilavuzlar/` klasörü tamamen bağımsız, göreli bağlantılarla çalışan **172 HTML sayfası**, **9 kategori stüdyo fotoğrafı**, **108 ürün görsel kartı** ve **ortak JS/CSS motoru** içerir.

## 1. GitHub Deposuna (`emreunlenen-rgb/talas`) Ekleme
- AI Studio üzerindeki **GitHub** eşitleme panelini kullanarak bu projeyi `emreunlenen-rgb/talas` deposuna (`feature/atolye-kilavuzlari` dalına) doğrudan aktarabilirsiniz.
- Web sitenizde alt klasör olarak yayınlamak için `kilavuzlar/` klasörünü sitenizin statik kök dizinine (`public/kilavuzlar/` veya kök `/kilavuzlar/`) kopyalamanız yeterlidir.

## 2. Mevcut Web Sayfasına Gömme (Embed)
Herhangi bir sayfada doğrudan gömmek için:
```html
<iframe
  src="/kilavuzlar/index.html"
  title="TALAŞ İnteraktif 3B Atölye Kılavuzları"
  style="width:100%;height:88vh;border:0;border-radius:12px;"
  loading="lazy"
></iframe>
```

## 3. Orijinal Üretici Fotoğraflarını Kalıcı Eşleştirme
1. İstediğiniz cihazın orijinal fotoğrafını `kilavuzlar/assets/images/{slug}.jpg` adıyla kaydedin (tam liste: `kilavuzlar/assets/images/PHOTO-MANIFEST.json`).
2. `npx tsx scripts/generate-kilavuzlar.mjs` komutunu çalıştırın — tüm HTML kartları ve ürün sayfaları otomatik olarak o fotoğrafı gösterecektir.
