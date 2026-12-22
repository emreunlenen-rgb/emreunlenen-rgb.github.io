# Paket 12 · İleri Ürün Deneyleri (Özellik Anahtarlı, Varsayılan Kapalı) — Teslim Notu

## Oluşturulan Dosyalar
- `final/deneyler/deneyler.js` — `window.TALAS.final.deneyler` modülü (klasik non-ESM tarayıcı betiği)
- `final/deneyler/test_12.js` — `window.TALAS.final.tests.p12()` doğrulama test paketi
- `final/deneyler/TESLIM.md` — teslim özeti

## Güvenlik, İzolasyon ve Varsayılan Kapalı Kuralları
- Tüm 5 deney `TALAS.final.sozlesme.flags` (`arRoomPreview`, `localShare`, `marketplaceCatalog`, `educatorClass`, `creditEstimator`) arkasındadır ve varsayılan olarak **`false` (kapalı)** gelir; ana ürün akışı bu deneyler olmadan %100 çalışır.
- Kapalı durumda çağrılan tüm prototip işlevleri `{ disabled: true, ok: false, ... }` döndürür.
- Tüm çıktılar ve arayüz paneli şu ticari olmayan prototip uyarısını açıkça taşır:
  > `Deneysel prototip — ticari hizmet değildir; gerçek ödeme, hesap, yayın veya öğrenci verisi kullanılmaz`

## Uygulanan 5 Prototip ve Panel
1. **`arRoomPreview` · `getScaledRoomPreview(project, roomMm)`**:
   - Projenin dış ölçülerinden 2B/3B ölçekli oda taban yerleşimini, ön yürüme ve kapı açılma/geçiş boşluğunu hesaplar; ölçeksiz projelerde (ör. Örnek B) eksik ölçüyü `0 mm` uydurmadan `dimensionsMissing: true` ile bildirir.
   - `probeWebXR()` / `probeWebXRAsync()` ile `navigator.xr` desteğini güvenli biçimde yoklar; destek yoksa hata fırlatmadan ölçekli 2B oda planına düşer.
2. **`localShare` · `createApprovedLocalSharePacket(project, opts)`**:
   - Açık `userApproved: true` onayı olmadan paket üretimini reddeder (`requiresApproval: true`).
   - Varsayılan olarak tüm ham görselleri (`imagesStripped: true`), e-posta adreslerini, hassas alanları ve Windows/Unix yerel dosya yollarını temizleyerek sıfır uzak yüklemeli (`remoteUpload: false`, `networkCalls: 0`) taşınabilir yerel JSON paketi üretir.
3. **`marketplaceCatalog` · `getSampleMarketplaceCatalog()`**:
   - 3 özgün ahşap eğitim planı sunar (`prototip_ornek: true`, `ticari_satis_yok: true`, `checkoutAvailable: false`, `paymentRequired: false`); `blueprintToTrialProject(id)` ile yalnızca `isTrial: true` deneme projesi açılabilir.
4. **`educatorClass` · `getAnonymousClassSample()`**:
   - `ogrenci-01`..`ogrenci-05` anonim kodlarıyla toplulaştırılmış sınıf ilerleme özeti döndürür; gerçek öğrenci adı, e-postası veya kişisel veri (PII) içermez (`anonymousOnly: true`, `containsRealPii: false`).
5. **`creditEstimator` · `estimateFreeFirstAndCredits(actionType, opts)`**:
   - İlk proje ücretsiz modelini (`freeFirstProjectEligible: true`, `effectiveCredits: 0`) ve işlem öncesi şeffaf kredi / USD aralığı tahminini (`estimatedCredits`, `estimatedUsdRange`, `requiresUserConfirm: true`) sıfır gerçek faturalamayla (`realBillingEnabled: false`, `charged: false`) hesaplar.
6. **Deney Paneli · `renderExperimentsPanel(project)` & `bindExperimentsPanel(container, project, onChange)`**:
   - Tüm 5 özellik anahtarını varsayılan kapalı düğmelerle listeler; canlı mini-demolar yalnızca ilgili anahtar açıldığında yüklenir, `Tümünü Sıfırla` tüm anahtarları tekrar `false` yapar ve tüm kullanıcı metinleri XSS'e karşı kaçışlanır.

## Test Özeti (`window.TALAS.final.tests.p12`)
- Ortam: Headless Chrome (gerçek DOM + `localStorage` + tarayıcı betik yüklemesi)
- Başarılı test sayısı: **32 / 32** (`failedCount: 0`)
- Doğrulanan kapsam: varsayılan kapalı kontrolü, kapalıyken `{ disabled: true }` dönüşü, 5 prototipin kabul testleri, XSS koruması, etkileşimli panel bağlama (`bindExperimentsPanel`) ve sıfırlama sonrası tüm 5 anahtarın `false` değerine dönüşü.
