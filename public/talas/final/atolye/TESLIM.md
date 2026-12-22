# Paket 06 · Atölyem, Ekipman ve Kişisel Üretim Yolu — Teslim Notu

## Oluşturulan Dosyalar
- `final/atolye/atolye_rota.js` — `window.TALAS.final.atolye` modülü (klasik non-ESM tarayıcı betiği)
- `final/atolye/test_06.js` — `window.TALAS.final.tests.p06()` doğrulama test paketi
- `final/atolye/TESLIM.md` — teslim özeti

## Uygulanan Özellikler

### 1. İsteğe Bağlı Kişisel Atölye Profili (`talas.final.atolye.1`)
- Mevcut `window.TALAS.ekipman` ve `talas.ekipman.1` kayıtlarını **değiştirmeden** salt-okunur okur (`readLegacyEkipman`, `createProfileFromLegacyEkipman`); yeni atölye profilini izole `talas.final.atolye.1` anahtarında saklar.
- Opsiyonel alanlar: `spaceMm: { width, depth, ceiling }`, `materialsOnHand[]`, `handTools[]`, `machines[]`, `experienceLevel` (`baslangic | orta | ileri`) ve `builtWorkbenches[]`.
- 3 hazır profil (`getPreset`, `listPresets`):
  - **`bos_atolye`**: "Atölyemi kuruyorum" için tamamen boş başlangıç (0 el aleti, 0 makine, 0 tezgâh).
  - **`ev_cnc_yok`**: Temel el aletleri + akülü matkap + el dairesel testere; başlangıçta CNC, tezgâh testere ve çalışma tezgâhı yok.
  - **`tam_atolye`**: Tezgâh testere, gönye kesme, dik freze, kalınlık planyası, onaylı çalışma tezgâhı ve toz emiş sistemi.

### 2. "Atölyemi Kuruyorum" Tezgâh Yaşam Döngüsü Kuralı
- **`isWorkbenchAvailableForProject(workshopState, project)`**:
  - `builtConfirmed !== true` (veya `userConfirmed !== true`) olan hiçbir tezgâh — `handTools` içinde geçse bile — **ASLA** hazır atölye kaynağı sayılmaz.
  - İlk çalışma tezgâhının kendi yapım aşamasında (`project.meta.role === 'ilk_tezgah'`), o tezgâh **kendi yapımı için ASLA hazır kaynak sayılmaz** (onaylandıktan sonra bile kendi `workbenchId` / `projectId` kaydı hariç tutulur).
- **`confirmWorkbenchBuilt(workshopState, workbenchProject, { userConfirmed: true })`**:
  - Yalnızca kullanıcı açıkça *"Tezgâh gerçek hayatta tamamlandı"* (`userConfirmed === true`) onayını verdiğinde `{ id, title, dims, confirmedAt }` kaydını `builtWorkbenches[]` dizisine ve `'calisma_tezgahi'` kaynağını atölye envanterine ekler.
  - Sonraki ürünler (`atolyemi-kuruyorum-dolap`) onaylı tezgâhı anında hazır kaynak olarak görür; yapılabilir işlem sayısı artar, dışarıda hazırlatma maliyeti ve süre katsayısı iyileşir, eksik tezgâh uyarıları kalkar.

### 3. İşlem Bazlı Üretim Rotası ve Sıkı Güvenlik Kalkanı (`evaluateProductionRoute`)
- `project.operations[]` içindeki her işlemi 4 açık durumdan birine ayırır: `yapilabilir`, `disarida_hazirlat`, `ek_bilgi_gerekli`, `uzman_destegi`.
- Dönüş sözleşmesi: `{ profileId, workbenchReady, operations[], outsourcedCount, doableCount, estimatedTimeFactor, outsourcedCostTry, safetyWarnings[] }` (ek olarak `infoNeededCount`, `specialistCount`, `availableResources`, `spaceCheck`).
- **Sıkı Güvenlik Kalkanı (`checkSafetyGuard`, `FORBIDDEN_UNSAFE_WORKAROUNDS`)**: Eksik makine/ekipman durumunda tehlikeli uydurma çözümleri (el dairesel testereyi ters çevirip tezgâh testere yapma, mengenesiz/kılavuzsuz serbest dik freze, dengesiz yüzeyde motorlu kesim, spirale ahşap bıçağı takma, el planyasını ters bağlama, koruyucusuz tezgâh testere) kesinlikle önermez; güvenli `disarida_hazirlat`, el aleti veya `uzman_destegi` yolunu ve `safetyWarnings[]` kaydını üretir.

### 4. Doğrulanmış vs Örnek Donanım Kartları (`getHardwareCards`)
- `verified: true, cardKind: 'dogrulanmis'` kartları (DIN 68150, ISO 4017/DIN 933, System 32 açık standart metaverisiyle) ile `verified: false, cardKind: 'ornek'` eğitim kartlarını (açıkça fabrika kataloğu olmadığı uyarısı ve `isFactoryCatalog: false` ile) ayrı gruplar hâlinde (`{ verified, examples, all }`) döndürür.

## Doğrulama Sonucu
- `window.TALAS.final.tests.p06()` gerçek tarayıcı ortamında (Chromium headless) çalıştırıldı: **46 / 46 test geçti** (`failedCount: 0`).
