# Paket 04 · Parametrik Mobilya ve Kısıt Çözümü — Teslim Notu

## Oluşturulan Dosyalar
- `final/geometri/geometri.js` — `window.TALAS.final.geometri` modülü (klasik non-ESM tarayıcı betiği)
- `final/geometri/test_04.js` — `window.TALAS.final.tests.p04()` doğrulama test paketi
- `final/geometri/TESLIM.md` — teslim özeti

## Uygulanan Özellikler

### 1. Ortak Sözleşmeli 6 Parametrik Ürün Ailesi (`Project.parts[]` & `Project.measurements{}`)
- **`raf`** (İki Yanlı Raf): `dis_en - 2*yan_kalinlik - toplam_bosluk` (`800 - 2×18 - 2 = 762` → `18 → 16` ile `766 mm`). `shelfMount === 'gecmeli'` seçiliyse yanlar arası formül **kesinlikle uygulanmaz**; geçerli `kanal_derinligi` girilene kadar `raf_net_en = null` tutulur ve `gecmeli_formul_durdu` kritik hatası üretilir.
- **`kutu`** (Kavelalı Kutu): `t`, `l`, `a`, `p` → `merkez_x = t / 2`, `d2 = l - a + p`; duvar kırılma (`d2 >= wallLimit`) ve dipte kalan kavela (`a + d2 <= l`) denetimleri.
- **`cerceve`** (Gönyeli Resim Çerçevesi): `w`, `h`, `t` → `innerW = w - 2*t`, `innerH = h - 2*t`, `diagonal_target = hypot(w, h)`.
- **`cekmece`** (Çekmece Kutusu): `w`, `r`, `t` → `boxW = w - 2*r`, `frontW = boxW - 2*t` ve ray boşluğu/çakışma denetimi.
- **`masa`** (Çalışma Masası): `w`, `d`, `h`, `t`, `b`, `e` → `legLen = h - t`, `longRail = w - 2*(e + b)`, `shortRail = d - 2*(e + b)`, `legCenter = b / 2`.
- **`tezgah`** ("Atölyemi kuruyorum" Çalışma Tezgâhı): `alan_en`, `alan_derinlik`, `dis_en`, `derinlik`, `dis_boy`, `tabla_kalinlik`, `ayak_kesit`, `tasma` → `ayak_boyu`, `uzun_kayit`, `kisa_kayit`, `alt_raf_en`; atölye alanına sığma ve güvenli yürüme payı kontrolü ile açıkça yapısal yük/dayanım iddiası içermeyen eğitim örneği damgası (`educationalOnly: true`, `noStructuralClaim: true`, `loadClaim: false`).

### 2. Kısıt Çözücü (`solve(project)`) ve Güvenlik Kuralları
- **Perspektif piksel oranı reddi**: Doğrulanmamış ölçek/fotoğraf üzerinde piksel oranından gerçek `mm` ölçüsü üretilmesi `convertPixelRatioToMm` ve `solve` içinde reddedilir; `issues[]` içine `perspektif_piksel_reddedildi` uyarısı eklenir.
- **Yayılım**: Kalınlık, dış ölçü, malzeme, taşma, geçme/kanal ve ray/boşluk değişimleri `measurements`, `parts` ve `joints` alanlarına otomatik yayılır.
- **Kısıt ve hata tespiti (`issues[]`)**: Negatif/sıfır parça ölçüleri (`kritik`), parça çakışması / atölye oda taşması (`kritik`), kör delik/kanal derinliği kırılma hataları (`kritik`) ve topolojik DFS ile bağımlılık döngüsü tespiti (`detectCycle`, `bagimlilik_dongusu`).
- **Onay geçersiz kılma**: Yukarı yönlü bir ölçünün değeri veya kaynağı değiştiğinde, daha önce `onaylandi` işaretlenmiş bağımlı ölçüler zincirleme olarak `reviewState: 'gozden_gecir'` durumuna çekilir.
- **Kesim listesi hazır kilidi**: `project.meta.cutListReady` yalnızca sıfır kritik hata, sıfır bilinmeyen zorunlu ölçü, döngüsüzlük ve ölçekli model durumunda `true` olur; aksi hâlde `false` kalır ve `project.meta.scenarioLabel = 'Eğitim senaryosu — doğrulanmamış'` damgalanır.

### 3. Ürün Örnekleri ve Testler
- `getProductExamples()`: 6 ürün ailesinin her biri için 1 geçerli + 1 çelişkili olmak üzere toplam **12 örnek** döndürür.
- `window.TALAS.final.tests.p04()`: Raf `18→16` (`762→766`), geçmeli engel, onay geçersiz kılma, 12 ürün örneği, `A → B → A` döngü tespiti, doğrulanmamış perspektif piksel reddi, tezgâh oda taşması ve sıfır dayanım iddiası varsayımı kontrollerini doğrular.
