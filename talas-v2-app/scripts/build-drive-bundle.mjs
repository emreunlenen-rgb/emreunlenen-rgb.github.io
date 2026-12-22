#!/usr/bin/env node
/**
 * TALAŞ — Google Drive & Antigravity Handoff Bundle Packager
 *
 * Packages two clean, standard UTF-8 ZIP archives + Antigravity instructions into public/exports/:
 *   1. talas-kilavuzlar-standalone.zip  (172 standalone HTML pages, images, engine, styles, JSONs)
 *   2. talas-tam-proje-kaynak.zip       (Entire React + Three.js + Vite + scripts + kilavuzlar project)
 *   3. ANTIGRAVITY-KURULUM-TALIMATI.md  (Exact instructions & copy-paste prompt for Antigravity)
 *   4. MANIFEST.json                    (Exact byte sizes, counts, and timestamps for Drive upload UI)
 */

import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const EXPORTS_DIR = path.join(ROOT, 'public', 'exports');
fs.mkdirSync(EXPORTS_DIR, {recursive: true});

const standaloneZip = path.join(EXPORTS_DIR, 'talas-kilavuzlar-standalone.zip');
const fullProjectZip = path.join(EXPORTS_DIR, 'talas-tam-proje-kaynak.zip');
const guidePath = path.join(EXPORTS_DIR, 'ANTIGRAVITY-KURULUM-TALIMATI.md');
const manifestPath = path.join(EXPORTS_DIR, 'MANIFEST.json');

// Write clear Antigravity handoff guide (Turkish + concise technical steps)
const nowIso = new Date().toISOString();
const dateTag = nowIso.slice(0, 10);

const antigravityGuide = `# TALAŞ — İnteraktif 3B Atölye Akademisi (Antigravity Entegrasyon Paketi)

Oluşturulma Tarihi: ${nowIso}

Bu Google Drive klasörü, **TALAŞ — İnteraktif 3B Atölye Akademisi** projesinin tamamını diğer bilgisayarınızdaki **Antigravity** üzerinden doğrudan web sitenize (\`emreunlenen-rgb/talas\`) gömebilmeniz için hazırlanmıştır.

## Klasör İçeriği
1. **\`talas-kilavuzlar-standalone.zip\`**
   - Tamamen bağımsız, göreli bağlantılarla çalışan \`kilavuzlar/\` klasörünün tamamı:
   - **172 bağımsız HTML sayfası** (1 ana katalog, 9 kategori, 54 cihaz türü, 108 ürün sayfası)
   - **9 özgün kategori stüdyo fotoğrafı** + doğrulanan ürün referans fotoğrafları (\`kilavuzlar/assets/images/\`)
   - **108 model kimlik kartı** (\`kilavuzlar/assets/images/cards/\`) + \`PHOTO-MANIFEST.json\`
   - **108 Google Flow prompt JSON dosyası** (\`kilavuzlar/assets/flow-prompts/\`)
   - Ortak JS/CSS motoru (\`engine/\`, \`styles/\`, \`catalog.json\`, \`progress.json\`)

2. **\`talas-tam-proje-kaynak.zip\`**
   - Tüm **React + TypeScript + Three.js + Vite** kaynak kodları:
   - 54 cihaz türünün tamamı (108 model) için özgün yuvarlatılmış 3B PBR model üreticileri (\`src/models/builders/\`)
   - Canlı çalışma animasyonu, ses sentezi ve 20 görevli oyunlaştırma müfredatı (\`src/engine/\`, \`src/data/\`)
   - Sol panel + tam ekran 3B stüdyo arayüzü (\`src/components/\`)
   - Otomatik HTML ve 3B üretim scriptleri (\`scripts/generate-kilavuzlar.mjs\`, \`scripts/batch-image-to-3d.mjs\`)
   - Eksiksiz \`kilavuzlar/\` çıktısı

---

## Diğer Bilgisayardaki Antigravity'ye Verebileceğiniz Hazır Komut

\`\`\`text
Google Drive'daki talaş klasörünün altındaki bu paket klasöründen talas-kilavuzlar-standalone.zip ve talas-tam-proje-kaynak.zip dosyalarını al.
1) emreunlenen-rgb/talas deposunda feature/atolye-kilavuzlari dalına geç (yoksa oluştur).
2) talas-kilavuzlar-standalone.zip içindeki kilavuzlar/ klasörünü sitenin statik kök dizinine (veya public/kilavuzlar/ altına) eksiksiz çıkar.
3) Ana web sitesinde "Atölye Kılavuzları" bağlantısını /kilavuzlar/index.html adresine yönlendir (veya ilgili sayfaya iframe ile göm).
4) İstersen talas-tam-proje-kaynak.zip içindeki 3B WebGL stüdyo uygulamasını (npm install && npm run build) ayrı bir alt rota olarak entegre et.
\`\`\`

## Hızlı Web Sitesi Gömme (Embed) Kodu

\`\`\`html
<iframe
  src="/kilavuzlar/index.html"
  title="TALAŞ İnteraktif 3B Atölye Kılavuzları"
  style="width: 100%; height: 88vh; border: 0; border-radius: 12px;"
  loading="lazy"
></iframe>
\`\`\`
`;

fs.writeFileSync(guidePath, antigravityGuide, 'utf-8');

// Use Python 3 standard zipfile module to create clean cross-platform UTF-8 ZIP archives
const pyScript = `
import os, sys, zipfile

root = sys.argv[1]
standalone_zip = sys.argv[2]
full_zip = sys.argv[3]

def zip_dir(src_dir, out_zip, prefix_in_zip):
    count = 0
    with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for dirpath, dirnames, filenames in os.walk(src_dir):
            dirnames.sort()
            filenames.sort()
            for fn in filenames:
                abs_p = os.path.join(dirpath, fn)
                rel_p = os.path.relpath(abs_p, src_dir)
                arcname = os.path.join(prefix_in_zip, rel_p).replace('\\\\', '/')
                zf.write(abs_p, arcname)
                count += 1
    return count

standalone_count = zip_dir(os.path.join(root, 'kilavuzlar'), standalone_zip, 'kilavuzlar')

EXCLUDE_DIRS = {'node_modules', 'dist', '.git', '.aistudio', 'exports'}
EXCLUDE_FILES = {'firebase-applet-config.json', '.env', '.env.local', 'bun.lock'}

full_count = 0
with zipfile.ZipFile(full_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted([d for d in dirnames if d not in EXCLUDE_DIRS])
        filenames.sort()
        for fn in filenames:
            if fn in EXCLUDE_FILES:
                continue
            abs_p = os.path.join(dirpath, fn)
            rel_p = os.path.relpath(abs_p, root).replace('\\\\', '/')
            zf.write(abs_p, rel_p)
            full_count += 1

print(f"{standalone_count},{full_count}")
`;

const countsRaw = execFileSync('python3', ['-c', pyScript, ROOT, standaloneZip, fullProjectZip], {
  encoding: 'utf-8',
}).trim();
const [standaloneFilesCount, fullProjectFilesCount] = countsRaw.split(',').map((n) => Number(n) || 0);

const files = [
  {
    name: 'ANTIGRAVITY-KURULUM-TALIMATI.md',
    url: '/exports/ANTIGRAVITY-KURULUM-TALIMATI.md',
    mimeType: 'text/markdown',
    sizeBytes: fs.statSync(guidePath).size,
    descriptionTr: 'Diğer bilgisayardaki Antigravity için hazır kurulum komutu ve entegrasyon rehberi',
  },
  {
    name: 'talas-kilavuzlar-standalone.zip',
    url: '/exports/talas-kilavuzlar-standalone.zip',
    mimeType: 'application/zip',
    sizeBytes: fs.statSync(standaloneZip).size,
    fileCount: standaloneFilesCount,
    descriptionTr: '172 bağımsız HTML sayfası, görseller, ortak motor ve JSON katalog arşivi',
  },
  {
    name: 'talas-tam-proje-kaynak.zip',
    url: '/exports/talas-tam-proje-kaynak.zip',
    mimeType: 'application/zip',
    sizeBytes: fs.statSync(fullProjectZip).size,
    fileCount: fullProjectFilesCount,
    descriptionTr: 'Tüm React + Three.js + 54 adet 3B model kaynak kodları + scriptler + kilavuzlar/',
  },
];

const manifest = {
  generatedAt: nowIso,
  suggestedSubfolderName: `TALAS-3B-Atolye-Kilavuzlari-${dateTag}`,
  defaultParentFolderQuery: 'talaş',
  totalSizeBytes: files.reduce((s, f) => s + f.sizeBytes, 0),
  files,
};

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
console.log(
  `Built Drive export bundle in public/exports/: standalone=${standaloneFilesCount} files (${(
    files[1].sizeBytes /
    1024 /
    1024
  ).toFixed(2)} MB), full=${fullProjectFilesCount} files (${(files[2].sizeBytes / 1024 / 1024).toFixed(2)} MB).`
);
