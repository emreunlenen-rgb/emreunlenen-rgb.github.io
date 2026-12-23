# TALAŞ — Design 2.0 | Tasarım Kararları (`TALAS_DESIGN_DECISIONS.md`)

## 1. Bilgi Mimarisi ve Navigasyon (6 → 3 Temel Alan)

- **Önce:** Üst çubukta 6 ayrı düğme (`Bana Öğret`, `Mobilya Kütüphanesi`, `Atölye Merkezi`, `Usta Vitrini`, `🛠 Ustanın Defteri`, `Profil`).
- **Sonra:** **3 temel alan** — **`Öğren`** · **`Keşfet`** · **`Atölye`** + kompakt **`?` (Yardım & Tanıtım)** + kompakt **`Profil`** (rütbe & TP).
- **Korunan Alternatif Erişimler:**
  - *Usta Vitrini:* `Keşfet` → `Usta Vitrini` sekmesi (ve `TALAS.pano.open()`).
  - *Ustanın Defteri:* `Atölye` → `Ustanın Defteri` (varsayılan ilk sekme) ve Ana Sayfa altından doğrudan erişim (`TALAS.uygulama.openProjectStudio()`).
  - *Atölyemi Kuruyorum:* `Atölye` → `Oda Planı & Tezgâhlar` üst çubuğu.

## 2. Ana Sayfa (Tek Baskın CTA, Düşük Bilişsel Yük)

- **Önce:** Üstte tam boy video, kariyer şeridi, 5 kart, kütüphane şeridi, vitrin şeridi ve Ustanın Defteri kartı aynı anda yarışıyordu.
- **Sonra:** Sakin İskandinav ahşap açılış alanı, kısa davetkâr motto ve **tek baskın birincil eylem** (*“Üretime başla”* veya devam eden çalışma varsa *“Kaldığın yerden devam et”*). 5 başlangıç modeli nefes alan kart ızgarasında; tanıtım videosu ve ikincil kısayollar dikkat dağıtmayan kompakt açılır alanlarda.

## 3. 3B Çalışma Alanı Bağlamsal Araç Grubu (15 → 5 Görünür Kontrol)

- **Önce:** `.ws-cams` içinde 15 ayrı buton/seçim (`1440px`’te bile 2 satıra taşıyor, `320px`’te sahneyi eziyordu).
- **Sonra:** Yalnız 5 temel bağlamsal kontrol doğrudan görünür:
  1. Kamera görünüm seçici (`Tezgâh / Üstten / Atölye`)
  2. `📏 Metre`
  3. `🔍 Röntgen`
  4. `🎤 Sesli Usta`
  5. `⚙ Görünüm & Araçlar ▾` (açılır menü içinde: `Etiketler`, `Rehber`, `Ahşap Türü`, `Ses`, `Oku`, `Kamera Sıfırla`, `Yakınlaş/Uzaklaş`, `Kısayollar`).
- **Sonuç:** Benzersiz hiçbir işlev veya DOM ID’si kaldırılmadan üst araç çubuğundaki görünür kontrol sayısı **%60+ azaltıldı**.

## 4. Görsel Kimlik ve Design Token’ları (`cekirdek/tasarim2.css`)

| Token | Değer | Kullanım & Kontrast Notu |
|---|---|---|
| `--bg` | `#F5F2EC` | Sıcak İskandinav kâğıt/ham ahşap arka plan |
| `--surface` | `#FFFDF9` | Kartlar ve birincil içerik yüzeyleri |
| `--surface-2` | `#EAE4DA` | İkincil yüzeyler, sekme şeritleri |
| `--ink` | `#292824` | Birincil metin (`#F5F2EC` üzerinde ~13.4:1 kontrast — WCAG AAA) |
| `--ink-muted` | `#555249` | İkincil açıklama metinleri (`#F5F2EC` üzerinde ~6.9:1 — WCAG AA+) |
| `--walnut` | `#805B3D` | Ceviz ahşap vurgusu (büyük metin/kenarlık/rozet) |
| `--forest` | `#244236` | Ana marka & baskın CTA (beyaz metinle ~11.2:1 — WCAG AAA) |
| `--sage` | `#52634F` | Doğal yeşil ikincil vurgu |
| `--focus` | `#D4922A` | Yüksek görünürlüklü odak halkası (`3px solid`, `2px offset`) |

Harici font ağı bağımlılığı eklenmedi; sistem hümanist sans-serif + `tabular-nums` monospace yığını tüm Türkçe karakterlerde (`ğüşıöçĞÜŞİÖÇ`) sıfır gecikmeyle (0 ms FOIT/FOUT) çalışır.

## 5. Etkileşimli İlk Kullanım (Onboarding Intro — `cekirdek/intro.js`)

- 5 adım, kullanıcı hızında, otomatik zaman aşımı yok, atlanabilir (`Atla`, `Kapat ×`, `Escape`).
- 3. adımda gerçek kullanıcı verisini değiştirmeyen etkileşimli kavela birleşim denemesi (hem sürgü hem klavye düğmesi + `aria-live` ekran okuyucu durumu).
- Tercih `talas.intro.v2` anahtarında saklanır; `localStorage` kapalıysa çökmez; `?` Yardım menüsünden her zaman yeniden açılabilir.
