# TALAŞ — 3B Marangozluk ve Mobilya Stüdyosu (Taşınabilir Proje Paketi)

Bu klasör, TALAŞ uygulamasının en güncel ve eksiksiz kaynak kodlarını içerir; **VS Code, Cursor, Windsurf, WebStorm** veya başka herhangi bir IDE ile doğrudan açılıp çalıştırılabilir.

## Hızlı Başlangıç (Herhangi Bir IDE)

1. Bu klasörü (`TALAS-Portable`) istediğiniz IDE ile açın.
2. Terminalde bağımlılıkları kurun:
   ```bash
   npm install
   ```
3. Yerel geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
4. Üretim derlemesi (build) almak için:
   ```bash
   npm run build
   ```

## Önemli Klasör ve Dosyalar

- `src/App.tsx` — Ana uygulama kabuğu, üst menü, küresel arama, Erişilebilirlik Merkezi ve Ekipmanlarım bağlantıları.
- `src/components/LandingPageView.tsx` — Ana sayfa.
- `src/components/OgrenMasteryView.tsx` — 6 temel disiplin × 5 zorluk kademesi etkileşimli eğitimler.
- `src/components/FurnitureLibraryView.tsx` & `public/atolye-v2/` — 3B İskandinav Atölye, 0–0 mm kerf kesim paftası, 1:1 AR yerleştirme ve özel tasarım 3B köprüsü.
- `src/components/AiRoomDesignerView.tsx` — Fotoğraftan Tasarla (Yeniden Ölçekle, Boşluğa Özel Tasarla, Kendi Tasarımlarım) ve Hazır Malzeme Listesi.
- `src/components/DigitalTutorWidget.tsx` & `src/engine/geminiAi.ts` — Ekipmanlarım listesine duyarlı, Türkçe seslendirmeli Dijital Usta.
- `src/components/AccessibilityPanel.tsx` & `src/index.css` — Yüksek kontrast, renk körlüğü filtreleri, disleksi dostu okuma ve okuma kılavuzu.
- `src/components/EquipmentOnboardingModal.tsx` & `src/data/userEquipment.ts` — Ekipmanlarım seçim sistemi.
- `src/data/customDesignsStore.ts` & `src/engine/ustalikStore.ts` — Kendi Tasarımlarım arşivi, topluluk onayı ve Ustalık Puanı (TP) sistemi.
- `src/engine/cloudAuth.ts` — Google ile Giriş ve yerel kayıt senkronizasyonu.

## Notlar

- `node_modules`, `dist` ve `.git` klasörleri taşınabilirlik için hariç tutulmuştur; başka bir bilgisayara veya IDE'ye kopyaladığınızda sadece `npm install` çalıştırmanız yeterlidir.
- Gemini API anahtarı güvenlik nedeniyle koda gömülmemiştir; arayüzdeki **🔑 Anahtar** simgesinden tarayıcıya girilir.
