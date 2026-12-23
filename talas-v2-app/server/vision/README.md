# TALAŞ · Paket 01 · Yerel Görsel Analiz Proxy Sunucusu (`server/vision`)

Bu klasör, tarayıcıdan gönderilen mobilya fotoğraflarını API anahtarını tarayıcıya sızdırmadan yapılandırılmış bir multimodal görsel analiz sağlayıcısına ileten **sağlayıcı bağımsız** yerel proxy sunucusunu içerir.

## Desteklenen Sağlayıcılar
`TALAS_VISION_PROVIDER` ortam değişkeni ile seçilir:
- `gemini` (Google Gemini `generateContent` API)
- `openai` (OpenAI Chat Completions multimodal API)
- `anthropic` (Anthropic Messages multimodal API)
- `custom` (`TALAS_VISION_ENDPOINT` ile özel yerel/kurumsal uç nokta)

## Kurulum ve Başlatma
Gereksinim: **Node.js 18+** (harici `npm` paketi gerekmez; yalnız yerleşik `node:http`, `node:crypto`, `node:fs`, `fetch` ve `AbortController` kullanılır).

1. Örnek ortam dosyasını kopyalayın (gerçek anahtarı asla git deposuna eklemeyin):
   ```powershell
   Copy-Item server\vision\.env.example server\vision\.env
   ```
2. `server/vision/.env` dosyasında en azından `TALAS_VISION_PROVIDER`, `TALAS_VISION_API_KEY` ve `TALAS_VISION_MODEL` alanlarını doldurun.
3. `Talas-Antigravity` kök dizininden sunucuyu başlatın:
   ```powershell
   node server/vision/vision_server.mjs
   ```

## Uç Noktalar
- `GET http://127.0.0.1:8787/api/vision/health` — Sunucu durumu ve yapılandırma özeti (anahtar döndürmez).
- `POST http://127.0.0.1:8787/api/vision/analyze` — Açık kullanıcı onayı (`userConsent: true`) ve EXIF/GPS temizlenmiş görsel verisiyle analiz isteği.

## Güvenlik ve Gizlilik Kuralları
- API anahtarları ve ham görsel baytları **asla** konsola veya hata yanıtlarına yazılmaz (`redactLog`).
- Dosya adı işlenmez; içerik yalnızca görsel baytlarının SHA-256 parmak iziyle tanımlanır.
- MIME türü (`image/jpeg`, `image/png`, `image/webp`), dosya bayt başlığı (magic bytes), azami boyut (`4 MB`), zaman aşımı (`AbortController`), maliyet tavanı ve katı JSON şeması sunucu tarafında da doğrulanır.
- API anahtarı eksikse sunucu HTTP `501` (`API_KEY_MISSING`) döner; **asla sahte canlı API yanıtı üretmez**.

## Yerel Ortam Durumu (Dürüst Not)
Bu geliştirme makinesinde şu anda **Node.js kurulu değildir** ve **canlı API anahtarı tanımlı değildir**. Bu nedenle:
- `vision_server.mjs` canlı bir ücretli sağlayıcıya karşı çalıştırılmamıştır.
- Tarayıcı istemcisi (`final/ai/analiz.js`) yerel proxy yokluğunda veya anahtar eksikliğinde kullanıcıyı sessizce sahte sonuca yönlendirmez; açık şekilde manuel işaretleme ve kayıtlı eğitim örnekleri (`demo: true, liveApi: false`) yedeğini sunar.
