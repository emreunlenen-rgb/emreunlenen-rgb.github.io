# TALAŞ · Paket 01 Teslim Notu (Gerçek Görsel Analiz ve API)

## Oluşturulan Dosyalar
- `server/vision/.env.example`: Yalnızca ortam değişkeni adları ve güvenli varsayılan sınırlar (sıfır gerçek API anahtarı).
- `server/vision/vision_server.mjs`: Node.js 18+ yerleşik modülleriyle çalışan, sağlayıcı bağımsız (`gemini`, `openai`, `anthropic`, `custom`) yerel multimodal görsel analiz proxy sunucusu; boyut/MIME/magic-byte, zaman aşımı (`AbortController`), maliyet tavanı, açık onay (`userConsent: true`), katı JSON şema doğrulama ve anahtar/görsel gizleyen loglama (`redactLog`) uygular.
- `server/vision/README.md`: Yerel proxy kurulum, başlatma ve ortam durumu belgesi.
- `final/ai/analiz.js`: Klasik tarayıcı betiği (`window.TALAS.final.ai`):
  - `stripImageMetadata`: Canvas yeniden kodlama ve bayt düzeyinde JPEG APP1/EXIF/COM + PNG tEXt/eXIf temizliği.
  - `buildDisclosure`: Cihaz dışına çıkacak görsel boyutları, sağlayıcı, tahmini maliyet/tavan ve zorunlu açık kullanıcı onayı (`userConsent: true`) bildirimi.
  - `validateVisionResponse`: Katı şema, prototip kirliliği, betik/XSS enjeksiyonu ve `demo=true && liveApi=true` çelişki engeli.
  - `analyzeImage`: Dosya adından bağımsız SHA-256 içerik parmak izi, MIME + magic-byte + 4 MB sınırı, maliyet tavanı, `AbortSignal` / `timeoutMs`, eksik anahtar (`501`/`401`), bozuk JSON, çevrimdışı/ağ hatası için `manual_or_example` yedeği (`demo: true, liveApi: false`).
  - `toProjectPatch`: Doğrulanmış çıktıyı `TALAS.final.sozlesme` kanıt (`gorsel_ai`), ölçeksiz fotoğrafta `bilinmiyor`/`null` ölçü, yalnız etiketli adaylarda `varsayim` ve eksik sorulara dönüştürür; mevcut kullanıcı ölçülerini ezmez.
- `final/ai/test_01.js`: `window.TALAS.final.tests.p01()` kendi kendine yeterli birim test paketi.

## Çalıştırma ve Test Komutları
- **Tarayıcı birim testi** (HTML içinde `final/sozlesme.js`, `final/ornekler/ornekler.js`, `final/ai/analiz.js`, `final/ai/test_01.js` yüklendikten sonra):
  ```js
  await window.TALAS.final.tests.p01();
  ```
- **Yerel proxy başlatma** (Node.js 18+ kurulu bir ortamda, `Talas-Antigravity/` dizininden):
  ```powershell
  Copy-Item server\vision\.env.example server\vision\.env
  node server/vision/vision_server.mjs
  ```

## Doğrulananlar vs. Engellenen / Test Edilemeyenler
- **Çalışan ve doğrulanan**:
  - `window.TALAS.final.tests.p01()` başsız Microsoft Edge (Chromium) üzerinde çalıştırıldı: **40 / 40 kontrol geçti** (dosya adı değişmezliği `kanepe.jpg` / `masa_123.jpg` / `IMG_999.png`, MIME & magic-byte & 4 MB reddi, JPEG EXIF/GPS ve PNG tEXt temizliği, onay & maliyet tavanı reddi, bozuk JSON / XSS / `__proto__` reddi, 501/401 eksik anahtar yedeği, ağ/çevrimdışı yedek, iptal/zaman aşımı, sıfır sahte canlı API etiketi ve `toProjectPatch` sözleşme koruması).
  - `server/vision/vision_server.mjs` V8 sözdizimi doğrulamasından (`SYNTAX_OK`) geçti.
- **Engellenen / canlı çalıştırılmayan**:
  - Bu yerel makinede **Node.js kurulu değildir** ve **canlı API anahtarı bulunmamaktadır**.
  - Bu nedenle `vision_server.mjs` canlı bir HTTP portu üzerinde başlatılmamış ve ücretli dış sağlayıcıya (Gemini/OpenAI/Anthropic) gerçek ağ çağrısı yapılmamıştır.
