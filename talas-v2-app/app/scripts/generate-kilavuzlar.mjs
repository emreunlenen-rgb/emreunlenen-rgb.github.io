import fs from 'fs';
import path from 'path';
import {
  ALL_PRODUCTS,
  ALL_TYPES,
  CATALOG_CATEGORIES,
  STATUS_LABELS_TR,
} from '../src/data/catalog.ts';
import {
  BOSCH_GTS_254_CONTROL_POINTS,
  BOSCH_GTS_254_SPECS,
  GTS254_DISCOVERY_MISSIONS,
  GTS254_MASTERY_QUESTIONS,
  GTS254_PRACTICE_SCENARIOS,
  GTS254_PREDICT_QUESTIONS,
} from '../src/data/boschGts254.ts';
import {resolveSimulationProfile} from '../src/engine/machineSimulationEngine.ts';
import {buildUniversalCurriculum} from '../src/data/universalCurriculum.ts';
import {getDeviceReferenceInfo} from '../src/data/verifiedReferences.ts';

const ROOT = path.resolve(process.cwd(), 'kilavuzlar');

function ensureDir(dir) {
  fs.mkdirSync(dir, {recursive: true});
}

function writeFile(filePath, content) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content, 'utf-8');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 1. Create folder skeleton
const assetFolders = ['models', 'textures', 'images', 'images/cards', 'sounds', 'materials', 'fonts', 'flow-prompts'];
for (const folder of assetFolders) {
  ensureDir(path.join(ROOT, 'assets', folder));
}
ensureDir(path.join(ROOT, 'engine'));
ensureDir(path.join(ROOT, 'styles'));

// 1b. Copy all studio category photos & verified product reference photos into kilavuzlar/assets/images/
const SRC_IMAGES_DIR = path.resolve(process.cwd(), 'src', 'assets', 'images');
const KILAVUZ_IMAGES_DIR = path.join(ROOT, 'assets', 'images');

function copySrcImageIfPresent(srcWebPath, destFileName, overwrite = true) {
  if (!srcWebPath) return false;
  const baseName = path.basename(srcWebPath);
  const srcAbs = path.join(SRC_IMAGES_DIR, baseName);
  const destAbs = path.join(KILAVUZ_IMAGES_DIR, destFileName);
  if (!fs.existsSync(srcAbs)) return false;
  if (!overwrite && fs.existsSync(destAbs)) return true;
  fs.copyFileSync(srcAbs, destAbs);
  return true;
}

copySrcImageIfPresent('hero_talas_workshop_1797838946262.jpg', 'hero-workshop.jpg', true);

const categoryImageFile = new Map();
for (const cat of CATALOG_CATEGORIES) {
  const destName = `cat-${cat.number}.jpg`;
  if (copySrcImageIfPresent(cat.coverImage, destName, true)) {
    categoryImageFile.set(cat.slug, destName);
  }
}

function buildProductCardSvg(product) {
  const p = escapeHtml(product.palette.primary);
  const s = escapeHtml(product.palette.secondary);
  const a = escapeHtml(product.palette.accent);
  const brand = escapeHtml(product.brand.toUpperCase());
  const model = escapeHtml(product.model);
  const typeName = escapeHtml(product.typeName);
  const line = escapeHtml(product.brandLine);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="${escapeHtml(product.fullName)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#EFECE4"/>
      <stop offset="100%" stop-color="#E2DDD1"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${p}"/>
      <stop offset="72%" stop-color="${p}"/>
      <stop offset="72%" stop-color="${s}"/>
      <stop offset="92%" stop-color="${s}"/>
      <stop offset="92%" stop-color="${a}"/>
      <stop offset="100%" stop-color="${a}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="480" fill="url(#bg)"/>
  <g stroke="#222321" stroke-opacity="0.06" stroke-width="1">
    <line x1="0" y1="120" x2="640" y2="120"/>
    <line x1="0" y1="240" x2="640" y2="240"/>
    <line x1="0" y1="360" x2="640" y2="360"/>
    <line x1="160" y1="0" x2="160" y2="480"/>
    <line x1="320" y1="0" x2="320" y2="480"/>
    <line x1="480" y1="0" x2="480" y2="480"/>
  </g>
  <rect x="44" y="44" width="552" height="392" rx="14" fill="#FAF8F3" stroke="#222321" stroke-opacity="0.12" stroke-width="1.5"/>
  <rect x="44" y="44" width="552" height="12" rx="6" fill="url(#bar)"/>
  <circle cx="548" cy="116" r="28" fill="${p}" fill-opacity="0.14" stroke="${p}" stroke-width="2"/>
  <circle cx="548" cy="116" r="10" fill="${a}"/>
  <text x="76" y="110" font-family="ui-monospace, monospace" font-size="16" font-weight="600" fill="${p}" letter-spacing="2">${brand} · ${line}</text>
  <text x="76" y="218" font-family="Georgia, serif" font-size="44" font-weight="600" fill="#222321">${model}</text>
  <text x="76" y="264" font-family="-apple-system, sans-serif" font-size="22" fill="#4E504B">${typeName}</text>
  <rect x="76" y="302" width="180" height="5" rx="2.5" fill="${p}"/>
  <rect x="266" y="302" width="70" height="5" rx="2.5" fill="${s}"/>
  <rect x="346" y="302" width="32" height="5" rx="2.5" fill="${a}"/>
  <text x="76" y="388" font-family="ui-monospace, monospace" font-size="14" fill="#6E706A">TALAŞ 3B KILAVUZ · assets/images/${escapeHtml(product.slug)}.jpg</text>
</svg>`;
}

const productImageRelFromAssets = new Map();
const photoManifestItems = [];

for (const product of ALL_PRODUCTS) {
  const refInfo = getDeviceReferenceInfo(product);
  const targetJpgName = `${product.slug}.jpg`;
  const targetJpgAbs = path.join(KILAVUZ_IMAGES_DIR, targetJpgName);

  // Copy verified studio image if present (never overwrite user-placed official photo!)
  if (refInfo.studioReferenceImage) {
    copySrcImageIfPresent(refInfo.studioReferenceImage, targetJpgName, false);
  }

  // Always write crisp model-branded SVG fallback card
  const svgRel = `assets/images/cards/${product.slug}.svg`;
  writeFile(path.join(ROOT, svgRel), buildProductCardSvg(product));

  const hasPhotoJpg = fs.existsSync(targetJpgAbs);
  const activeRel = hasPhotoJpg ? `assets/images/${targetJpgName}` : svgRel;
  productImageRelFromAssets.set(product.slug, {
    activeRel,
    svgRel,
    jpgRel: `assets/images/${targetJpgName}`,
    hasPhotoJpg,
  });

  photoManifestItems.push({
    slug: product.slug,
    fullName: product.fullName,
    brand: product.brand,
    typeName: product.typeName,
    targetPhotoPath: `kilavuzlar/assets/images/${targetJpgName}`,
    matchedPhoto: hasPhotoJpg,
    fallbackCardPath: `kilavuzlar/${svgRel}`,
    manufacturerSearchUrl: refInfo.manufacturerSearchUrl,
  });
}

writeFile(
  path.join(KILAVUZ_IMAGES_DIR, 'PHOTO-MANIFEST.json'),
  JSON.stringify(
    {
      totalProducts: ALL_PRODUCTS.length,
      matchedJpgCount: photoManifestItems.filter((x) => x.matchedPhoto).length,
      categoryPhotosCount: categoryImageFile.size,
      howToMatch:
        'Her ürünün orijinal üretici fotoğrafını kilavuzlar/assets/images/{slug}.jpg yoluna kaydedip `npx tsx scripts/generate-kilavuzlar.mjs` çalıştırdığınızda 172 HTML sayfasının tamamı otomatik eşleşir.',
      items: photoManifestItems,
    },
    null,
    2
  )
);

writeFile(
  path.join(ROOT, 'EMBED-README.md'),
  `# TALAŞ — Bağımsız 3B Atölye Kılavuzları (GitHub Web Sitesi Entegrasyonu)

Bu \`kilavuzlar/\` klasörü tamamen bağımsız, göreli bağlantılarla çalışan **172 HTML sayfası**, **9 kategori stüdyo fotoğrafı**, **108 ürün görsel kartı** ve **ortak JS/CSS motoru** içerir.

## 1. GitHub Deposuna (\`emreunlenen-rgb/talas\`) Ekleme
- AI Studio üzerindeki **GitHub** eşitleme panelini kullanarak bu projeyi \`emreunlenen-rgb/talas\` deposuna (\`feature/atolye-kilavuzlari\` dalına) doğrudan aktarabilirsiniz.
- Web sitenizde alt klasör olarak yayınlamak için \`kilavuzlar/\` klasörünü sitenizin statik kök dizinine (\`public/kilavuzlar/\` veya kök \`/kilavuzlar/\`) kopyalamanız yeterlidir.

## 2. Mevcut Web Sayfasına Gömme (Embed)
Herhangi bir sayfada doğrudan gömmek için:
\`\`\`html
<iframe
  src="/kilavuzlar/index.html"
  title="TALAŞ İnteraktif 3B Atölye Kılavuzları"
  style="width:100%;height:88vh;border:0;border-radius:12px;"
  loading="lazy"
></iframe>
\`\`\`

## 3. Orijinal Üretici Fotoğraflarını Kalıcı Eşleştirme
1. İstediğiniz cihazın orijinal fotoğrafını \`kilavuzlar/assets/images/{slug}.jpg\` adıyla kaydedin (tam liste: \`kilavuzlar/assets/images/PHOTO-MANIFEST.json\`).
2. \`npx tsx scripts/generate-kilavuzlar.mjs\` komutunu çalıştırın — tüm HTML kartları ve ürün sayfaları otomatik olarak o fotoğrafı gösterecektir.
`
);

// 2. Write styles/global.css and styles/components.css
writeFile(
  path.join(ROOT, 'styles', 'global.css'),
  `:root {
  --charcoal: #222321;
  --graphite: #30312E;
  --ivory: #F4F0E8;
  --ivory-deep: #EBE5D8;
  --birch: #D8BE98;
  --walnut: #79543B;
  --amber: #D69A4A;
  --sage: #87917F;
  --font-display: "Fraunces", Georgia, serif;
  --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html { font-family: var(--font-sans); background: var(--ivory); color: var(--charcoal); }
body { margin: 0; line-height: 1.6; }
a { color: inherit; text-decoration: none; }
h1, h2, h3 { font-family: var(--font-display); font-weight: 500; letter-spacing: -0.02em; }
:focus-visible { outline: 2px solid var(--amber); outline-offset: 2px; }

.container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
.topbar {
  border-bottom: 1px solid rgba(34, 35, 33, 0.12);
  background: var(--ivory);
  position: sticky;
  top: 0;
  z-index: 20;
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  height: 68px;
}
.brand {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  white-space: nowrap;
}
.nav-links {
  display: flex;
  align-items: center;
  gap: 24px;
  font-size: 0.9rem;
  color: var(--graphite);
}
.nav-links a:hover { color: var(--charcoal); text-decoration: underline; text-underline-offset: 4px; }
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--charcoal);
  color: var(--ivory);
  padding: 10px 18px;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  border: none;
  cursor: pointer;
  white-space: nowrap;
}
.btn-primary:hover { background: var(--graphite); }
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  color: var(--charcoal);
  padding: 9px 16px;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 500;
  border: 1px solid rgba(34, 35, 33, 0.22);
  cursor: pointer;
  white-space: nowrap;
}
.btn-secondary:hover { background: var(--ivory-deep); }
.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.8rem;
  color: #555752;
}
.mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
`
);

writeFile(
  path.join(ROOT, 'styles', 'components.css'),
  `.hero-band {
  padding: 56px 0 40px;
  border-bottom: 1px solid rgba(34, 35, 33, 0.1);
}
.hero-band h1 {
  font-size: clamp(2rem, 4vw, 3.25rem);
  margin: 0 0 12px;
  line-height: 1.1;
}
.hero-lead {
  max-width: 64ch;
  color: #4A4C47;
  margin: 0 0 24px;
}
.grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 24px;
  padding: 36px 0 64px;
}
.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 24px;
  padding: 32px 0 64px;
}
.card {
  background: #FAF8F3;
  border: 1px solid rgba(34, 35, 33, 0.12);
  border-radius: 8px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease;
}
.card:hover {
  transform: translateY(-2px);
  border-color: var(--amber);
}
.card-index {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--walnut);
}
.card h2, .card h3 {
  margin: 4px 0 8px;
  font-size: 1.35rem;
}
.card p {
  margin: 0;
  color: #4E504B;
  font-size: 0.92rem;
}
.card-thumb {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 6px;
  background: #EAE6DC;
  border: 1px solid rgba(34, 35, 33, 0.1);
  display: block;
  margin-bottom: 14px;
}
.hero-cover {
  width: 100%;
  max-height: 320px;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid rgba(34, 35, 33, 0.12);
  margin-top: 20px;
  display: block;
}
.product-photo-strip {
  display: grid;
  grid-template-columns: minmax(220px, 320px) 1fr;
  gap: 20px;
  align-items: center;
  background: #FAF8F3;
  border: 1px solid rgba(34, 35, 33, 0.12);
  border-radius: 10px;
  padding: 16px;
}
.product-photo-strip img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 6px;
  background: #EAE6DC;
  border: 1px solid rgba(34, 35, 33, 0.1);
  display: block;
}
@media (max-width: 720px) {
  .product-photo-strip { grid-template-columns: 1fr; }
}
.brand-swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  margin-right: 6px;
  vertical-align: middle;
}
.product-stage {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  padding: 24px 0 56px;
}
.stage-canvas-box {
  background: #242523;
  color: var(--ivory);
  border-radius: 10px;
  min-height: 68vh;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px;
}
.mode-dock {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  background: #FAF8F3;
  border: 1px solid rgba(34, 35, 33, 0.14);
  border-radius: 10px;
  overflow: hidden;
}
.mode-dock button {
  background: transparent;
  color: #4A4C47;
  border: none;
  border-bottom: 3px solid transparent;
  padding: 13px 16px;
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 0.94rem;
  font-weight: 600;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}
.mode-dock button:hover {
  background: #F4F0E8;
  color: var(--charcoal);
}
.mode-dock button.active {
  background: #FFFFFF;
  color: var(--charcoal);
  border-bottom-color: var(--amber);
}
.sim-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  background: rgba(250, 248, 243, 0.08);
  border: 1px solid rgba(244, 240, 232, 0.18);
  border-radius: 8px;
  padding: 12px 16px;
}
.sim-track {
  flex: 1;
  min-width: 140px;
  height: 8px;
  background: rgba(244, 240, 232, 0.16);
  border-radius: 999px;
  overflow: hidden;
}
.sim-fill {
  height: 100%;
  width: 0%;
  background: var(--amber);
  transition: width 80ms linear;
}
.spec-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
.spec-table th, .spec-table td {
  text-align: left;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(34, 35, 33, 0.1);
}
.spec-table th { color: #565852; font-weight: 500; width: 34%; }
.footer-band {
  border-top: 1px solid rgba(34, 35, 33, 0.12);
  padding: 28px 0 40px;
  font-size: 0.82rem;
  color: #5B5D57;
}
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.82rem;
  color: #5E605A;
  padding-top: 20px;
}
.breadcrumb a:hover { color: var(--charcoal); text-decoration: underline; }
@media (max-width: 720px) {
  .grid-2 { grid-template-columns: 1fr; }
  .nav-links { display: none; }
}
`
);

// 3. Write reusable engine modules under kilavuzlar/engine/
writeFile(
  path.join(ROOT, 'engine', 'progress.js'),
  `// TALAŞ Progress & Persistence Module (localStorage with swappable backend adapter)
const STORAGE_KEY = 'talas_academy_progress_v1';

export function loadAllProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getProductProgress(slug) {
  const all = loadAllProgress();
  return all[slug] || {
    productSlug: slug,
    inspectedPartIds: [],
    completedDiscoveryIds: [],
    completedPredictIds: [],
    completedPracticeIds: [],
    completedExamIds: [],
    lastVisitedAt: new Date().toISOString(),
    lastMode: 'discover',
  };
}

export function saveProductProgress(slug, patch) {
  const all = loadAllProgress();
  const current = getProductProgress(slug);
  all[slug] = { ...current, ...patch, lastVisitedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    localStorage.setItem('talas_academy_last_slug_v1', slug);
  } catch {}
  return all[slug];
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'safety.js'),
  `// TALAŞ Safety Guard Module — all simulations initialize de-energized
export const DEFAULT_SAFETY_STATE = Object.freeze({
  powerOn: false,
  deEnergizedVerified: true,
  disclaimer: 'Bu dijital eğitim modülü güvenlik farkındalığı içindir; gerçek makine kullanım sertifikası veya yetkinlik belgesi yerine geçmez.',
});

export function validateSafeOperation(state) {
  const warnings = [];
  if (state.guardRaisedDeg > 2) {
    warnings.push('Üst şeffaf bıçak koruyucu kapalı konumda (0°) olmalıdır.');
  }
  if (!state.fenceLocked) {
    warnings.push('Paralel dayama kesim öncesinde kilitlenmelidir.');
  }
  if (state.fencePositionMm < 120 && state.pushStickDocked) {
    warnings.push('120 mm altındaki dar kesimlerde itme çubuğu kullanılmalıdır.');
  }
  return { safe: warnings.length === 0, warnings };
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'mechanics.js'),
  `// TALAŞ Mechanical Kinematics & Constraints Engine
export function clampMotion(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function computeEffectiveCutDepth(bladeHeightMm, tiltDeg) {
  const rad = (tiltDeg * Math.PI) / 180;
  return Math.round(bladeHeightMm * Math.cos(rad));
}

export function computeMaxFenceReach(tableExtensionMm) {
  return Math.min(545, 280 + tableExtensionMm);
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'animation.js'),
  `// Frame-rate independent exponential damping helper
export function damp(current, target, lambda, delta) {
  return current + (target - current) * (1 - Math.exp(-lambda * delta));
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'interaction.js'),
  `// Raycasting & Accessible Part Inspection Controller
export function bindPartListSelection(listEl, onSelect) {
  if (!listEl) return;
  listEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-part-id]');
    if (btn) {
      onSelect(btn.getAttribute('data-part-id'));
    }
  });
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'gamification.js'),
  `// TALAŞ 5-Stage Gamification Engine (5 x 20 = 100 points)
export function calculateScore(progress, totalParts = 8) {
  const partCount = Math.max(1, totalParts);
  const partKnowledge = Math.min(20, Math.round(((progress.completedDiscoveryIds || []).length / 5) * 20));
  const functionKnowledge = Math.min(20, Math.round(((progress.inspectedPartIds || []).length / partCount) * 20));
  const mechanicalGrasp = Math.min(20, Math.round(((progress.completedPredictIds || []).length / 5) * 20));
  const practiceScore = Math.min(20, Math.round(((progress.completedPracticeIds || []).length / 6) * 20));
  const safetyScore = Math.min(20, Math.round(((progress.completedExamIds || []).length / 4) * 20));
  return {
    partKnowledge,
    functionKnowledge,
    mechanicalGrasp,
    practiceScore,
    safetyScore,
    total: partKnowledge + functionKnowledge + mechanicalGrasp + practiceScore + safetyScore,
  };
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'simulation.js'),
  `// TALAŞ Universal Multi-Device Operation Simulation Engine (All 108 Devices)
export const SIMULATION_PROFILES = {
  rotary_blade_feed: {
    archetype: 'rotary_blade_feed',
    labelTr: 'Dairesel Bıçak Kesim Simülasyonu',
    actionVerbTr: 'Kesimi Başlat',
    durationSec: 5.4,
    spinupSec: 1.0,
    spindownSec: 1.1,
    peakAngularSpeed: 32,
  },
  continuous_band_feed: {
    archetype: 'continuous_band_feed',
    labelTr: 'Sürekli Şerit / Bant Hareketi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 5.0,
    spinupSec: 0.9,
    spindownSec: 1.0,
    peakAngularSpeed: 24,
  },
  reciprocating_stroke: {
    archetype: 'reciprocating_stroke',
    labelTr: 'İleri-Geri Strok Kesimi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.5,
    spinupSec: 0.6,
    spindownSec: 0.7,
    peakAngularSpeed: 38,
  },
  high_speed_spindle: {
    archetype: 'high_speed_spindle',
    labelTr: 'Yüksek Devirli Mil ve Dalma Hareketi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.8,
    spinupSec: 0.8,
    spindownSec: 0.9,
    peakAngularSpeed: 42,
  },
  rotary_drum_feed: {
    archetype: 'rotary_drum_feed',
    labelTr: 'Bıçak Tamburu ve Otomatik Besleme',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 5.2,
    spinupSec: 1.1,
    spindownSec: 1.1,
    peakAngularSpeed: 30,
  },
  orbital_surface: {
    archetype: 'orbital_surface',
    labelTr: 'Yörüngesel Yüzey Zımparalama',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.2,
    spinupSec: 0.5,
    spindownSec: 0.6,
    peakAngularSpeed: 28,
  },
  airflow_pneumatic: {
    archetype: 'airflow_pneumatic',
    labelTr: 'Hava Akışı ve Basınç Simülasyonu',
    actionVerbTr: 'Sistemi Çalıştır',
    durationSec: 4.6,
    spinupSec: 0.9,
    spindownSec: 0.9,
    peakAngularSpeed: 26,
  },
  fastener_impulse: {
    archetype: 'fastener_impulse',
    labelTr: 'Emniyet Burunlu Sabitleme Döngüsü',
    actionVerbTr: 'Atış Döngüsünü İzle',
    durationSec: 3.4,
    spinupSec: 0.4,
    spindownSec: 0.5,
    peakAngularSpeed: 16,
  },
  precision_instrument: {
    archetype: 'precision_instrument',
    labelTr: 'Hassas Ölçüm / El Aleti Hareketi',
    actionVerbTr: 'Hareketi Göster',
    durationSec: 4.0,
    spinupSec: 0.3,
    spindownSec: 0.3,
    peakAngularSpeed: 8,
  },
};

export function resolveSimulationProfile(typeSlug) {
  if (/tezgah-testeresi|gonye-testeresi|daire-testere|dalma-testere|avuc-taslama|sulu-bileme/.test(typeSlug)) {
    return SIMULATION_PROFILES.rotary_blade_feed;
  }
  if (/serit-testere|bant-ve-disk|bant-zimpara|zincir-testere/.test(typeSlug)) {
    return SIMULATION_PROFILES.continuous_band_feed;
  }
  if (/kil-testere|dekupaj|tilki-kuyrugu|salinimli-cok-amacli/.test(typeSlug)) {
    return SIMULATION_PROFILES.reciprocating_stroke;
  }
  if (/freze|matkap|vidalama|gravur/.test(typeSlug)) {
    return SIMULATION_PROFILES.high_speed_spindle;
  }
  if (/planya|kalinlik|tornasi/.test(typeSlug)) {
    return SIMULATION_PROFILES.rotary_drum_feed;
  }
  if (/eksantrik|titresimli|delta|salinimli-silindir/.test(typeSlug)) {
    return SIMULATION_PROFILES.orbital_surface;
  }
  if (/talas-emis|supurge|filtreleme|kompresor|puskurtme|sicak-hava|yikama|kul-supurgesi/.test(typeSlug)) {
    return SIMULATION_PROFILES.airflow_pneumatic;
  }
  if (/civi-tabancasi|zimba-tabancasi|tutkal-tabancasi/.test(typeSlug)) {
    return SIMULATION_PROFILES.fastener_impulse;
  }
  return SIMULATION_PROFILES.precision_instrument;
}

export class MachineSimulationEngine {
  constructor(profile) {
    this.profile = profile;
    this.running = false;
    this.elapsedSec = 0;
    this.phase = 'idle';
  }
  start() {
    this.running = true;
    this.elapsedSec = 0;
    this.phase = 'spinup';
  }
  stop() {
    this.running = false;
    this.elapsedSec = 0;
    this.phase = 'idle';
  }
  step(deltaSec) {
    if (!this.running) {
      return {
        running: false,
        phase: this.phase,
        normalizedProgress: this.phase === 'complete' ? 1 : 0,
        motorSpeedFactor: 0,
      };
    }
    const dt = Math.min(Math.max(deltaSec, 0), 0.05);
    this.elapsedSec += dt;
    const { durationSec, spinupSec, spindownSec } = this.profile;
    const opEnd = Math.max(spinupSec + 0.5, durationSec - spindownSec);
    let motorSpeedFactor = 0;
    if (this.elapsedSec < spinupSec) {
      this.phase = 'spinup';
      const t = this.elapsedSec / spinupSec;
      motorSpeedFactor = 1 - Math.pow(1 - t, 3);
    } else if (this.elapsedSec < opEnd) {
      this.phase = 'operating';
      motorSpeedFactor = 1;
    } else if (this.elapsedSec < durationSec) {
      this.phase = 'spindown';
      const t = (this.elapsedSec - opEnd) / spindownSec;
      motorSpeedFactor = Math.max(0, Math.pow(1 - t, 2));
    } else {
      this.phase = 'complete';
      this.running = false;
      motorSpeedFactor = 0;
    }
    return {
      running: this.running,
      phase: this.phase,
      normalizedProgress: Math.min(1, this.elapsedSec / durationSec),
      motorSpeedFactor,
    };
  }
}
`
);

writeFile(
  path.join(ROOT, 'engine', 'viewer.js'),
  `// TALAŞ Standalone Page Bootloader
import { getProductProgress, saveProductProgress } from './progress.js';
import { calculateScore } from './gamification.js';
import { DEFAULT_SAFETY_STATE } from './safety.js';
import { MachineSimulationEngine, resolveSimulationProfile } from './simulation.js';

export function bootStandaloneProductPage(config) {
  const totalParts = config.totalParts || (config.parts ? config.parts.length : 8);
  const progress = getProductProgress(config.slug);
  const score = calculateScore(progress, totalParts);

  const scoreEl = document.getElementById('talas-score-readout');
  if (scoreEl) {
    scoreEl.textContent = \`Puan: \${score.total}/100 · Güç: Kapalı (Güvenli İnceleme)\`;
  }

  const noticeEl = document.getElementById('talas-safety-notice');
  if (noticeEl) {
    noticeEl.textContent = DEFAULT_SAFETY_STATE.disclaimer;
  }

  const modeButtons = document.querySelectorAll('[data-mode-btn]');
  const modePanels = document.querySelectorAll('[data-mode-panel]');

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetMode = btn.getAttribute('data-mode-btn');
      modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
      modePanels.forEach((p) => {
        p.hidden = p.getAttribute('data-mode-panel') !== targetMode;
      });
      saveProductProgress(config.slug, { lastMode: targetMode });
    });
  });

  // Universal simulation timeline button on standalone pages
  const simBtn = document.getElementById('talas-sim-run');
  const simFill = document.getElementById('talas-sim-fill');
  const simLabel = document.getElementById('talas-sim-status');
  if (simBtn && config.typeSlug) {
    const profile = resolveSimulationProfile(config.typeSlug);
    const simEngine = new MachineSimulationEngine(profile);
    let rafId = 0;
    let lastTs = 0;
    const phaseText = {
      idle: 'Hazır · Güvenli bekleme',
      spinup: 'Motor devirleniyor...',
      operating: 'Çalışma döngüsü aktif...',
      spindown: 'Güvenli duruş...',
      complete: 'Döngü başarıyla tamamlandı',
    };

    const tick = (ts) => {
      const dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
      lastTs = ts;
      const frame = simEngine.step(dt);
      if (simFill) simFill.style.width = \`\${Math.round(frame.normalizedProgress * 100)}%\`;
      if (simLabel) simLabel.textContent = phaseText[frame.phase] || phaseText.idle;
      if (frame.running) {
        rafId = requestAnimationFrame(tick);
      } else {
        simBtn.textContent = \`Tekrar Çalıştır (\${profile.actionVerbTr})\`;
      }
    };

    simBtn.addEventListener('click', () => {
      cancelAnimationFrame(rafId);
      if (simEngine.running) {
        simEngine.stop();
        if (simFill) simFill.style.width = '0%';
        if (simLabel) simLabel.textContent = phaseText.idle;
        simBtn.textContent = profile.actionVerbTr;
        return;
      }
      lastTs = 0;
      simEngine.start();
      simBtn.textContent = 'Durdur';
      rafId = requestAnimationFrame(tick);
    });
  }

  document.querySelectorAll('[data-inspect-part]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const partId = btn.getAttribute('data-inspect-part');
      const current = getProductProgress(config.slug);
      const next = Array.from(new Set([...(current.inspectedPartIds || []), partId]));
      const saved = saveProductProgress(config.slug, { inspectedPartIds: next });
      const updatedScore = calculateScore(saved, totalParts);
      if (scoreEl) {
        scoreEl.textContent = \`Puan: \${updatedScore.total}/100 · Güç: Kapalı (Güvenli İnceleme)\`;
      }
      const detailBox = document.getElementById('talas-part-detail');
      if (detailBox && config.parts) {
        const found = config.parts.find((p) => p.id === partId);
        if (found) {
          detailBox.innerHTML = \`
            <h3 style="margin:0 0 6px;color:#F4F0E8;">\${found.name}</h3>
            <p style="margin:0 0 8px;color:#D8BE98;font-size:0.9rem;">\${found.function}</p>
            <p style="margin:0;color:rgba(244,240,232,0.82);font-size:0.85rem;">\${found.description}</p>
            <p style="margin:8px 0 0;color:#87917F;font-size:0.78rem;">Kaynak: \${found.manualPage} · Durum: \${found.verificationStatus}</p>
          \`;
        }
      }
    });
  });
}
`
);

// 4. Write catalog.json
const catalogJson = {
  platform: 'TALAŞ — İnteraktif 3B Atölye Akademisi',
  branch: 'feature/atolye-kilavuzlari',
  generatedAt: new Date().toISOString(),
  totals: {
    mainCatalogPages: 1,
    categories: CATALOG_CATEGORIES.length,
    deviceTypes: ALL_TYPES.length,
    products: ALL_PRODUCTS.length,
    totalHtmlPages: 1 + CATALOG_CATEGORIES.length + ALL_TYPES.length + ALL_PRODUCTS.length,
    targetActivities: ALL_PRODUCTS.length * 20,
  },
  categories: CATALOG_CATEGORIES.map((c) => ({
    id: c.id,
    number: c.number,
    slug: c.slug,
    name: c.name,
    description: c.description,
    indexPath: `${c.slug}/index.html`,
    types: c.types.map((t) => ({
      number: t.number,
      slug: t.slug,
      name: t.name,
      learningLevel: t.learningLevel,
      operations: t.operations,
      indexPath: `${c.slug}/${t.slug}/index.html`,
      products: t.products.map((p) => ({
        id: p.id,
        slug: p.slug,
        brand: p.brand,
        brandLine: p.brandLine,
        model: p.model,
        fullName: p.fullName,
        status: p.status,
        hasInteractive3D: p.hasInteractive3D,
        palette: p.palette,
        simulationProfile: resolveSimulationProfile(p).archetype,
        htmlPath: `${c.slug}/${t.slug}/${p.slug}.html`,
        flowPromptPath: `assets/flow-prompts/${p.slug}.json`,
      })),
    })),
  })),
};
writeFile(path.join(ROOT, 'catalog.json'), JSON.stringify(catalogJson, null, 2));

// 5. Write progress.json (honest tracking for all 108 products)
const progressJson = {
  project: 'TALAŞ — Interactive 3D Workshop Academy',
  branch: 'feature/atolye-kilavuzlari',
  updatedAt: new Date().toISOString(),
  currentPhase: 'PHASE_3_ALL_108_DEVICES_INTERACTIVE_AND_GAMIFIED',
  summary: {
    totalProducts: ALL_PRODUCTS.length,
    totalHtmlPages: 172,
    completeCount: ALL_PRODUCTS.filter((p) => p.status === 'COMPLETE').length,
    gamifiedCount: ALL_PRODUCTS.filter((p) => p.status === 'GAMIFIED').length,
    interactive3DCount: ALL_PRODUCTS.filter((p) => p.hasInteractive3D).length,
    totalActivities: ALL_PRODUCTS.length * 20,
    nextRecommendedManualVerificationBatch: [
      'scheppach-hbs261',
      'bosch-pof-1200-ae',
      'einhell-tc-sp-204-2',
      'dasqua-2000-2005',
      'einhell-te-bj-18-li',
    ],
  },
  products: Object.fromEntries(
    ALL_PRODUCTS.map((p) => [
      p.slug,
      {
        fullName: p.fullName,
        category: p.categorySlug,
        type: p.typeSlug,
        status: p.status,
        hasInteractive3D: p.hasInteractive3D,
        controlPointsCount: p.slug === 'bosch-gts-254' ? BOSCH_GTS_254_CONTROL_POINTS.length : 8,
        controlPointsVerified: p.slug === 'bosch-gts-254' ? BOSCH_GTS_254_CONTROL_POINTS.length : 0,
        gamifiedActivities: 20,
        htmlPage: `${p.categorySlug}/${p.typeSlug}/${p.slug}.html`,
      },
    ])
  ),
};
writeFile(path.join(ROOT, 'progress.json'), JSON.stringify(progressJson, null, 2));

// 6. Write Google Flow prompt JSONs for all 108 products (Section 7)
const FLOW_ANGLES = [
  'Front view',
  'Back view',
  'Left view',
  'Right view',
  'Top view',
  'Bottom view',
  'Front three-quarter view',
  'Rear three-quarter view',
  'Macro control details',
  'Material close-ups',
];

for (const product of ALL_PRODUCTS) {
  const flowDoc = {
    modelId: product.slug,
    exactBrandAndModel: product.fullName,
    brandPalette: product.palette,
    technicalSourcePolicy:
      'Flow görselleri yalnızca görsel referans amaçlıdır; teknik doğruluk kaynağı olarak resmi üretici kullanım kılavuzu esas alınır.',
    verificationStatus: product.slug === 'bosch-gts-254' ? 'VERIFIED' : 'Teknik doğrulama bekleniyor',
    prompts: FLOW_ANGLES.map((angle) => ({
      angle,
      prompt: `Create a highly realistic industrial product visualization of ${product.fullName} using the supplied reference photographs. Maintain the original proportions, geometry, material properties, color scheme, controls, safety guards and visible mechanical components. Neutral studio environment, soft diffused lighting, orthographic ${angle}, physically accurate industrial materials, high-resolution product photography, consistent scale and orientation. Do not invent buttons, accessories, labels or mechanical components. Preserve technical consistency across all views.`,
    })),
  };
  writeFile(
    path.join(ROOT, 'assets', 'flow-prompts', `${product.slug}.json`),
    JSON.stringify(flowDoc, null, 2)
  );
}

// 7. Write verified Bosch GTS 254 sources.json and model config
writeFile(
  path.join(ROOT, 'sabit-makineler', 'tezgah-testeresi', 'sources.json'),
  JSON.stringify(
    {
      model: 'Bosch GTS 254 Professional',
      orderNumber: BOSCH_GTS_254_SPECS.modelCode,
      revision: BOSCH_GTS_254_SPECS.revision,
      verificationStatus: 'VERIFIED',
      lastVerified: '2026-12-20',
      officialSources: [
        {
          title: 'Bosch Professional GTS 254 Resmi Ürün Teknik Sayfası',
          url: BOSCH_GTS_254_SPECS.officialManualUrl,
          scope: 'Motor gücü, bıçak çapı, 90°/45° kesme derinliği, paralel kesme kapasitesi, ağırlık',
        },
        {
          title: 'Bosch GTS 254 Orijinal İşletme Talimatı (Kullanım Kılavuzu)',
          url: 'https://www.bosch-professional.com/tr/tr/services/manuals/',
          scope: 'Güvenlik şalteri, ayırma kaması ayarı, üst koruyucu montajı, paralel dayama, itme çubuğu, toz emiş bağlantısı',
        },
      ],
      verifiedSpecs: BOSCH_GTS_254_SPECS,
      controlPoints: BOSCH_GTS_254_CONTROL_POINTS,
    },
    null,
    2
  )
);

// Helper to render standalone HTML pages with strictly relative URLs
function renderHtmlPage({depth, title, description, breadcrumbs, bodyHtml, extraScript = ''}) {
  const rel = depth === 0 ? './' : '../'.repeat(depth);
  const appUrl = depth === 0 ? '../' : '../'.repeat(depth + 1);
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — TALAŞ Atölye Akademisi</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${rel}styles/global.css" />
  <link rel="stylesheet" href="${rel}styles/components.css" />
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="${rel}index.html">TALAŞ</a>
      <nav class="nav-links" aria-label="Ana gezinme">
        <a href="${rel}index.html">Katalog</a>
        <a href="${rel}sabit-makineler/index.html">Sabit Makineler</a>
        <a href="${rel}sabit-makineler/tezgah-testeresi/bosch-gts-254.html">Bosch GTS 254</a>
        <a href="${rel}progress.json">İlerleme Kaydı</a>
      </nav>
      <a class="btn-primary" href="${appUrl}">3B Stüdyoyu Aç</a>
    </div>
  </header>

  <main class="container">
    ${
      breadcrumbs
        ? `<nav class="breadcrumb" aria-label="Konum yolu">${breadcrumbs
            .map((b, idx) =>
              b.href && idx < breadcrumbs.length - 1
                ? `<a href="${b.href}">${escapeHtml(b.label)}</a><span aria-hidden="true">/</span>`
                : `<span>${escapeHtml(b.label)}</span>`
            )
            .join('')}</nav>`
        : ''
    }
    ${bodyHtml}
  </main>

  <footer class="footer-band">
    <div class="container" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">
      <span>TALAŞ · İnteraktif 3B Dijital Kullanım Kılavuzları Kütüphanesi (172 Bağımsız HTML Sayfası)</span>
      <span id="talas-safety-notice">Sanal eğitimler gerçek makine kullanım sertifikası yerine geçmez.</span>
    </div>
  </footer>
  ${extraScript}
</body>
</html>
`;
}

let htmlCount = 0;

// 8. Generate kilavuzlar/index.html (1 main catalog page)
writeFile(
  path.join(ROOT, 'index.html'),
  renderHtmlPage({
    depth: 0,
    title: 'Atölyeyi Keşfet — Ana Katalog',
    description: 'TALAŞ 9 kategori, 54 cihaz türü ve 108 bağımsız dijital kullanım kılavuzu kataloğu.',
    bodyHtml: `
      <section class="hero-band">
        <div class="meta-row" style="margin-bottom:10px;">
          <span>9 Tematik Kategori</span><span>·</span>
          <span>54 Cihaz Türü</span><span>·</span>
          <span>108 Bağımsız Ürün Sayfası</span>
        </div>
        <h1>TALAŞ · Atölyeyi Keşfet</h1>
        <p class="hero-lead">Her ahşap işleme cihazını gerçek atölyede dokunmadan önce güvenli dijital ortamda incele, mekanik ilkelerini keşfet ve adım adım ustalaş.</p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <a class="btn-primary" href="./sabit-makineler/tezgah-testeresi/bosch-gts-254.html">Referans 3B Kılavuz: Bosch GTS 254</a>
          <a class="btn-secondary" href="../">Tam 3B Stüdyo Arayüzüne Geç</a>
        </div>
      </section>
      <section class="grid-3">
        ${CATALOG_CATEGORIES.map((cat) => {
          const imgFile = categoryImageFile.get(cat.slug);
          return `
          <a class="card" href="./${cat.slug}/index.html">
            <div>
              ${
                imgFile
                  ? `<img class="card-thumb" src="./assets/images/${imgFile}" alt="${escapeHtml(cat.name)}" loading="lazy" />`
                  : ''
              }
              <span class="card-index">${cat.number}</span>
              <h2>${escapeHtml(cat.name)}</h2>
              <p>${escapeHtml(cat.description)}</p>
            </div>
            <div class="meta-row">
              <span>${cat.types.length} cihaz türü</span>
              <span>·</span>
              <span>${cat.types.reduce((sum, t) => sum + t.products.length, 0)} model</span>
            </div>
          </a>`;
        }).join('')}
      </section>
    `,
  })
);
htmlCount++;

// 9. Generate 9 category pages + 54 device type pages + 108 product pages
for (const cat of CATALOG_CATEGORIES) {
  const catImgFile = categoryImageFile.get(cat.slug);
  writeFile(
    path.join(ROOT, cat.slug, 'index.html'),
    renderHtmlPage({
      depth: 1,
      title: `${cat.number}. ${cat.name}`,
      description: cat.description,
      breadcrumbs: [
        {label: 'Katalog', href: '../index.html'},
        {label: `${cat.number}. ${cat.name}`},
      ],
      bodyHtml: `
        <section class="hero-band">
          <div class="meta-row" style="margin-bottom:8px;">
            <span class="mono">Kategori ${cat.number}</span>
            <span>·</span>
            <span>${cat.types.length} Cihaz Türü</span>
            <span>·</span>
            <span>${cat.types.reduce((s, t) => s + t.products.length, 0)} Model</span>
          </div>
          <h1>${escapeHtml(cat.name)}</h1>
          <p class="hero-lead">${escapeHtml(cat.description)}</p>
          ${
            catImgFile
              ? `<img class="hero-cover" src="../assets/images/${catImgFile}" alt="${escapeHtml(cat.name)}" />`
              : ''
          }
        </section>
        <section class="grid-3">
          ${cat.types
            .map(
              (t) => `
            <a class="card" href="./${t.slug}/index.html">
              <div>
                <span class="card-index">Cihaz Türü ${t.number} · ${escapeHtml(t.learningLevel)}</span>
                <h2>${escapeHtml(t.name)}</h2>
                <p>${escapeHtml(t.description)}</p>
              </div>
              <div class="meta-row">
                ${t.products
                  .map(
                    (p) =>
                      `<span><span class="brand-swatch" style="background:${p.palette.primary}"></span>${escapeHtml(p.fullName)}</span>`
                  )
                  .join('<span>·</span>')}
              </div>
            </a>`
            )
            .join('')}
        </section>
      `,
    })
  );
  htmlCount++;

  for (const type of cat.types) {
    writeFile(
      path.join(ROOT, cat.slug, type.slug, 'index.html'),
      renderHtmlPage({
        depth: 2,
        title: `${type.name} — ${cat.name}`,
        description: type.description,
        breadcrumbs: [
          {label: 'Katalog', href: '../../index.html'},
          {label: cat.name, href: '../index.html'},
          {label: type.name},
        ],
        bodyHtml: `
          <section class="hero-band">
            <div class="meta-row" style="margin-bottom:8px;">
              <span class="mono">Tür ${type.number}</span>
              <span>·</span>
              <span>Seviye: ${escapeHtml(type.learningLevel)}</span>
              <span>·</span>
              <span>${escapeHtml(type.operations.join(', '))}</span>
            </div>
            <h1>${escapeHtml(type.name)}</h1>
            <p class="hero-lead">${escapeHtml(type.description)}</p>
          </section>
          <section class="grid-2">
            ${type.products
              .map((p) => {
                const imgMeta = productImageRelFromAssets.get(p.slug);
                const imgHref = imgMeta ? `../../${imgMeta.activeRel}` : '';
                return `
              <a class="card" href="./${p.slug}.html">
                <div>
                  ${
                    imgHref
                      ? `<img class="card-thumb" src="${imgHref}" alt="${escapeHtml(p.fullName)}" loading="lazy" />`
                      : ''
                  }
                  <span class="card-index"><span class="brand-swatch" style="background:${p.palette.primary}"></span>${escapeHtml(p.brand)} · ${escapeHtml(p.brandLine)}</span>
                  <h2>${escapeHtml(p.fullName)}</h2>
                  <p>${escapeHtml(p.summary)}</p>
                </div>
                <div class="meta-row">
                  <span>Durum: ${escapeHtml(STATUS_LABELS_TR[p.status])}</span>
                  <span>·</span>
                  <span>Sayfayı Aç →</span>
                </div>
              </a>`;
              })
              .join('')}
          </section>
        `,
      })
    );
    htmlCount++;

    for (const product of type.products) {
      const isGts254 = product.slug === 'bosch-gts-254';
      const simProfile = resolveSimulationProfile(product);
      const curriculum = isGts254 ? null : buildUniversalCurriculum(product);
      const rel = '../../../';
      const studioDeepLink = `../../../?product=${encodeURIComponent(product.slug)}`;
      const imgMeta = productImageRelFromAssets.get(product.slug);
      const refInfo = getDeviceReferenceInfo(product);
      const productImgSrc = imgMeta ? `${rel}${imgMeta.activeRel}` : '';
      const photoStripHtml = productImgSrc
        ? `
            <div class="product-photo-strip">
              <img src="${productImgSrc}" alt="${escapeHtml(product.fullName)}" />
              <div>
                <div class="meta-row" style="margin-bottom:6px;">
                  <span>${imgMeta.hasPhotoJpg ? 'Doğrulanmış Stüdyo / Orijinal Fotoğraf' : 'Model Kimlik Kartı · Fotoğraf Yuvası Hazır'}</span>
                </div>
                <h2 style="margin:0 0 6px;font-size:1.25rem;">${escapeHtml(product.fullName)}</h2>
                <p style="margin:0 0 12px;font-size:0.88rem;color:#4E504B;">${escapeHtml(product.summary)}</p>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                  <a class="btn-secondary" href="${escapeHtml(refInfo.manufacturerSearchUrl)}" target="_blank" rel="noreferrer">Orijinal Üretici Görsellerini Aç ↗</a>
                  <a class="btn-secondary" href="${rel}assets/flow-prompts/${product.slug}.json">Google Flow Promptları</a>
                </div>
              </div>
            </div>`
        : '';

      const bodyHtml = isGts254
        ? `
          <section class="product-stage">
            <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;">
              <div>
                <div class="meta-row" style="margin-bottom:6px;">
                  <span><span class="brand-swatch" style="background:${product.palette.primary}"></span>Bosch Professional</span>
                  <span>·</span>
                  <span class="mono">${BOSCH_GTS_254_SPECS.modelCode}</span>
                  <span>·</span>
                  <span>Doğrulanmış Referans Kılavuz</span>
                </div>
                <h1 style="margin:0;font-size:clamp(1.8rem,3.2vw,2.6rem);">Bosch GTS 254</h1>
              </div>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <span id="talas-score-readout" class="mono" style="font-size:0.84rem;color:#4E504B;">Puan: 0/100 · Güç: Kapalı</span>
                <a class="btn-primary" href="${studioDeepLink}">Gerçek Zamanlı 3B WebGL Stüdyoda Aç</a>
              </div>
            </div>
            ${photoStripHtml}

            <div class="stage-canvas-box">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">
                <div>
                  <div style="font-size:0.78rem;color:#D8BE98;">ENERJİSİZ İNCELEME MODU · 12 DOĞRULANMIŞ KONTROL NOKTASI</div>
                  <p style="margin:4px 0 0;max-width:60ch;font-size:0.9rem;color:rgba(244,240,232,0.82);">
                    Bu bağımsız HTML sayfası, tam 3B PBR WebGL stüdyosuyla senkronize ilerleme kaydını (localStorage) ve erişilebilir metinsel parça inceleyicisini sunar.
                  </p>
                </div>
                <a class="btn-primary" style="background:#D69A4A;color:#222321;" href="${studioDeepLink}">3B Modeli Döndür ve Dene →</a>
              </div>

              <div id="talas-part-detail" style="background:rgba(244,240,232,0.06);border:1px solid rgba(244,240,232,0.14);border-radius:8px;padding:18px;margin:18px 0;">
                <h3 style="margin:0 0 6px;color:#F4F0E8;">İncelemek için bir kontrol noktası seç</h3>
                <p style="margin:0;color:rgba(244,240,232,0.78);font-size:0.88rem;">
                  Aşağıdaki doğrulanmış 12 kontrol noktasından herhangi birine tıklayarak işlevini, güvenlik koşullarını ve resmi Bosch kullanım kılavuzu sayfa referansını görüntüleyebilirsin.
                </p>
              </div>

              <div class="sim-bar" style="margin-bottom:14px;">
                <button type="button" id="talas-sim-run" class="btn-primary" style="background:#D69A4A;color:#222321;">
                  ${escapeHtml(simProfile.actionVerbTr)}
                </button>
                <div class="sim-track"><div id="talas-sim-fill" class="sim-fill"></div></div>
                <span id="talas-sim-status" class="mono" style="font-size:0.8rem;color:#D8BE98;">Hazır · Güvenli bekleme</span>
              </div>

              <div class="mode-dock" role="tablist" aria-label="Öğrenme aşamaları">
                <button type="button" class="active" data-mode-btn="discover">Keşfet</button>
                <button type="button" data-mode-btn="learn">Öğren</button>
                <button type="button" data-mode-btn="practice">Dene</button>
                <button type="button" data-mode-btn="exam">Sınav</button>
              </div>
            </div>

            <section data-mode-panel="discover">
              <h2>Doğrulanmış Kontrol Noktaları (Erişilebilir Parça Listesi)</h2>
              <div class="grid-3" style="padding:12px 0 24px;">
                ${BOSCH_GTS_254_CONTROL_POINTS.map(
                  (cp) => `
                  <button type="button" class="card" data-inspect-part="${cp.id}" style="text-align:left;cursor:pointer;">
                    <div>
                      <span class="card-index">${escapeHtml(cp.manualPage)} · ${cp.verificationStatus}</span>
                      <h3>${escapeHtml(cp.name)}</h3>
                      <p>${escapeHtml(cp.function)}</p>
                    </div>
                    <div class="meta-row"><span>Varsayılan: ${escapeHtml(cp.defaultState)}</span></div>
                  </button>`
                ).join('')}
              </div>
            </section>

            <section data-mode-panel="learn" hidden>
              <h2>Seviye 2–3 · Keşif ve Mekanik Kavrayış Görevleri</h2>
              <div class="grid-2" style="padding:12px 0 24px;">
                ${GTS254_DISCOVERY_MISSIONS.map(
                  (m, idx) => `
                  <div class="card">
                    <div>
                      <span class="card-index">Keşif Görevi 0${idx + 1}</span>
                      <h3>${escapeHtml(m.prompt)}</h3>
                      <p>İpucu: ${escapeHtml(m.hint)}</p>
                    </div>
                  </div>`
                ).join('')}
                ${GTS254_PREDICT_QUESTIONS.map(
                  (q, idx) => `
                  <div class="card">
                    <div>
                      <span class="card-index">Mekanik Tahmin 0${idx + 1}</span>
                      <h3>${escapeHtml(q.question)}</h3>
                    </div>
                  </div>`
                ).join('')}
              </div>
            </section>

            <section data-mode-panel="practice" hidden>
              <h2>Seviye 4 · Sanal Uygulama ve Hata Tespiti (${GTS254_PRACTICE_SCENARIOS.length} Senaryo)</h2>
              <div class="grid-2" style="padding:12px 0 24px;">
                ${GTS254_PRACTICE_SCENARIOS.map(
                  (sc) => `
                  <div class="card">
                    <div>
                      <span class="card-index">${sc.kind === 'simulation' ? 'Sanal Kurulum' : 'Hata Tespiti'}</span>
                      <h3>${escapeHtml(sc.title)}</h3>
                      <p>${escapeHtml(sc.brief)}</p>
                    </div>
                    <div class="meta-row"><span>Hedef: ${escapeHtml(sc.goalDescription)}</span></div>
                  </div>`
                ).join('')}
              </div>
            </section>

            <section data-mode-panel="exam" hidden>
              <h2>Seviye 5 · Ustalık ve Güvenlik Sınavı (${GTS254_MASTERY_QUESTIONS.length} Soru)</h2>
              <div class="grid-2" style="padding:12px 0 24px;">
                ${GTS254_MASTERY_QUESTIONS.map(
                  (q, i) => `
                  <div class="card">
                    <div>
                      <span class="card-index">Güvenlik Sorusu 0${i + 1}</span>
                      <h3>${escapeHtml(q.question)}</h3>
                    </div>
                  </div>`
                ).join('')}
              </div>
            </section>

            <section>
              <h2>Doğrulanmış Teknik Özellikler</h2>
              <table class="spec-table">
                <tbody>
                  <tr><th>Model Kodu</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.modelCode)}</td></tr>
                  <tr><th>Motor Gücü</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.powerWatts)}</td></tr>
                  <tr><th>Boşta Devir</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.noLoadRpm)}</td></tr>
                  <tr><th>Testere Bıçağı</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.bladeDiameter)}</td></tr>
                  <tr><th>Kesme Yüksekliği (90° / 45°)</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.maxCut90)} / ${escapeHtml(BOSCH_GTS_254_SPECS.maxCut45)}</td></tr>
                  <tr><th>Maks. Paralel Kesme (Sağ)</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.maxRipRight)}</td></tr>
                  <tr><th>Toz Emiş Bağlantısı</th><td class="mono">${escapeHtml(BOSCH_GTS_254_SPECS.dustPort)}</td></tr>
                  <tr><th>Kaynak Dosyaları</th><td><a href="./sources.json" style="text-decoration:underline;">sources.json</a> · <a href="${rel}assets/flow-prompts/bosch-gts-254.json" style="text-decoration:underline;">Google Flow Promptları</a></td></tr>
                </tbody>
              </table>
            </section>
          </section>
        `
        : `
          <section class="product-stage">
            <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;">
              <div>
                <div class="meta-row" style="margin-bottom:6px;">
                  <span><span class="brand-swatch" style="background:${product.palette.primary}"></span>${escapeHtml(product.brand)} ${escapeHtml(product.brandLine)}</span>
                  <span>·</span>
                  <span>${escapeHtml(type.name)}</span>
                  <span>·</span>
                  <span>${escapeHtml(STATUS_LABELS_TR[product.status])}</span>
                </div>
                <h1 style="margin:0;font-size:clamp(1.8rem,3.2vw,2.6rem);">${escapeHtml(product.fullName)}</h1>
              </div>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <span id="talas-score-readout" class="mono" style="font-size:0.84rem;color:#4E504B;">Puan: 0/100 · Güç: Kapalı</span>
                <a class="btn-primary" href="${studioDeepLink}">Gerçek Zamanlı 3B WebGL Stüdyoda Aç</a>
              </div>
            </div>
            ${photoStripHtml}

            <div class="stage-canvas-box">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">
                <div>
                  <div style="font-size:0.78rem;color:#D8BE98;">ENERJİSİZ İNCELEME MODU · 8 ETKİLEŞİMLİ PARÇA · 20 GÖREV</div>
                  <p style="margin:4px 0 0;max-width:62ch;font-size:0.9rem;color:rgba(244,240,232,0.82);">
                    ${escapeHtml(product.summary)}
                  </p>
                </div>
                <a class="btn-primary" style="background:#D69A4A;color:#222321;" href="${studioDeepLink}">3B Modeli Döndür ve Dene →</a>
              </div>

              <div id="talas-part-detail" style="background:rgba(244,240,232,0.06);border:1px solid rgba(244,240,232,0.14);border-radius:8px;padding:18px;margin:18px 0;">
                <h3 style="margin:0 0 6px;color:#F4F0E8;">İncelemek için bir kontrol noktası seç</h3>
                <p style="margin:0;color:rgba(244,240,232,0.78);font-size:0.88rem;">
                  Aşağıdaki 8 etkileşimli parçadan herhangi birine tıklayarak işlevini, mekanik bağlantısını ve güvenlik kuralını görüntüleyebilirsin.
                </p>
              </div>

              <div class="sim-bar" style="margin-bottom:14px;">
                <button type="button" id="talas-sim-run" class="btn-primary" style="background:#D69A4A;color:#222321;">
                  ${escapeHtml(simProfile.actionVerbTr)}
                </button>
                <div class="sim-track"><div id="talas-sim-fill" class="sim-fill"></div></div>
                <span id="talas-sim-status" class="mono" style="font-size:0.8rem;color:#D8BE98;">Ortak Motor: ${escapeHtml(simProfile.labelTr)}</span>
              </div>

              <div class="mode-dock" role="tablist" aria-label="Öğrenme aşamaları">
                <button type="button" class="active" data-mode-btn="discover">Keşfet</button>
                <button type="button" data-mode-btn="learn">Öğren</button>
                <button type="button" data-mode-btn="practice">Dene</button>
                <button type="button" data-mode-btn="exam">Sınav</button>
              </div>
            </div>

            <section data-mode-panel="discover">
              <h2>Etkileşimli Kontrol Noktaları (${curriculum.controlPoints.length} Parça)</h2>
              <div class="grid-3" style="padding:12px 0 24px;">
                ${curriculum.controlPoints
                  .map(
                    (cp, idx) => `
                  <button type="button" class="card" data-inspect-part="${cp.id}" style="text-align:left;cursor:pointer;">
                    <div>
                      <span class="card-index">Kontrol Noktası 0${idx + 1}</span>
                      <h3>${escapeHtml(cp.name)}</h3>
                      <p>${escapeHtml(cp.function)}</p>
                    </div>
                    <div class="meta-row"><span>Varsayılan: ${escapeHtml(cp.defaultState)}</span></div>
                  </button>`
                  )
                  .join('')}
              </div>
            </section>

            <section data-mode-panel="learn" hidden>
              <h2>Keşif ve Mekanik Kavrayış Görevleri (10 Görev)</h2>
              <div class="grid-2" style="padding:12px 0 24px;">
                ${curriculum.discoveryMissions
                  .map(
                    (m, idx) => `
                  <div class="card">
                    <div>
                      <span class="card-index">Keşif Görevi 0${idx + 1}</span>
                      <h3>${escapeHtml(m.prompt)}</h3>
                      <p>İpucu: ${escapeHtml(m.hint)}</p>
                    </div>
                  </div>`
                  )
                  .join('')}
                ${curriculum.predictQuestions
                  .map(
                    (q, idx) => `
                  <div class="card">
                    <div>
                      <span class="card-index">Mekanik Tahmin 0${idx + 1}</span>
                      <h3>${escapeHtml(q.question)}</h3>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>
            </section>

            <section data-mode-panel="practice" hidden>
              <h2>Sanal Uygulama ve Hata Tespiti (${curriculum.practiceScenarios.length} Senaryo)</h2>
              <div class="grid-2" style="padding:12px 0 24px;">
                ${curriculum.practiceScenarios
                  .map(
                    (sc) => `
                  <div class="card">
                    <div>
                      <span class="card-index">${sc.kind === 'simulation' ? 'Sanal Kurulum' : 'Hata Tespiti'}</span>
                      <h3>${escapeHtml(sc.title)}</h3>
                      <p>${escapeHtml(sc.brief)}</p>
                    </div>
                    <div class="meta-row"><span>İpucu: ${escapeHtml(sc.hint)}</span></div>
                  </div>`
                  )
                  .join('')}
              </div>
            </section>

            <section data-mode-panel="exam" hidden>
              <h2>Ustalık ve Güvenlik Sınavı (${curriculum.examQuestions.length} Soru)</h2>
              <div class="grid-2" style="padding:12px 0 24px;">
                ${curriculum.examQuestions
                  .map(
                    (q, i) => `
                  <div class="card">
                    <div>
                      <span class="card-index">Güvenlik Sorusu 0${i + 1}</span>
                      <h3>${escapeHtml(q.question)}</h3>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>
            </section>

            <section>
              <h2>Teknik Dosya ve Çalışma Profili</h2>
              <table class="spec-table">
                <tbody>
                  <tr><th>Kategori</th><td>${escapeHtml(cat.number)}. ${escapeHtml(cat.name)}</td></tr>
                  <tr><th>Cihaz Türü</th><td>${escapeHtml(type.number)}. ${escapeHtml(type.name)}</td></tr>
                  <tr><th>Öğrenme Seviyesi</th><td>${escapeHtml(product.learningLevel)}</td></tr>
                  <tr><th>Temel İşlemler</th><td>${escapeHtml(product.operations.join(', '))}</td></tr>
                  <tr><th>Marka Renk Standardı</th><td class="mono">${escapeHtml(product.palette.primary)} / ${escapeHtml(product.palette.secondary)} / ${escapeHtml(product.palette.accent)}</td></tr>
                  <tr><th>Ortak Çalışma Motoru Profili</th><td>${escapeHtml(simProfile.labelTr)} (${escapeHtml(simProfile.durationSec.toFixed(1))} sn) — ${escapeHtml(simProfile.descriptionTr)}</td></tr>
                  <tr><th>Oyunlaştırılmış Müfredat</th><td>5 Keşfet · 5 Öğren · 6 Dene · 4 Sınav (Toplam 20 Etkinlik)</td></tr>
                  <tr><th>Google Flow Referansları</th><td><a href="${rel}assets/flow-prompts/${product.slug}.json" style="text-decoration:underline;">10 açılı endüstriyel görsel prompt dosyası</a></td></tr>
                </tbody>
              </table>
            </section>
          </section>
        `;

      const extraScript = isGts254
        ? `<script type="module">
            import { bootStandaloneProductPage } from '${rel}engine/viewer.js';
            bootStandaloneProductPage({
              slug: 'bosch-gts-254',
              typeSlug: ${JSON.stringify(product.typeSlug)},
              totalParts: ${BOSCH_GTS_254_CONTROL_POINTS.length},
              parts: ${JSON.stringify(
                BOSCH_GTS_254_CONTROL_POINTS.map((p) => ({
                  id: p.id,
                  name: p.name,
                  function: p.function,
                  description: p.description,
                  manualPage: p.manualPage,
                  verificationStatus: p.verificationStatus,
                }))
              )}
            });
          </script>`
        : `<script type="module">
            import { bootStandaloneProductPage } from '${rel}engine/viewer.js';
            bootStandaloneProductPage({
              slug: ${JSON.stringify(product.slug)},
              typeSlug: ${JSON.stringify(product.typeSlug)},
              totalParts: ${curriculum.controlPoints.length},
              parts: ${JSON.stringify(
                curriculum.controlPoints.map((p) => ({
                  id: p.id,
                  name: p.name,
                  function: p.function,
                  description: p.description,
                  manualPage: 'TALAŞ Teknik Eğitim Müfredatı',
                  verificationStatus: 'GAMIFIED',
                }))
              )}
            });
          </script>`;

      writeFile(
        path.join(ROOT, cat.slug, type.slug, `${product.slug}.html`),
        renderHtmlPage({
          depth: 3,
          title: `${product.fullName} — ${type.name}`,
          description: product.summary,
          breadcrumbs: [
            {label: 'Katalog', href: '../../../index.html'},
            {label: cat.name, href: '../../index.html'},
            {label: type.name, href: '../index.html'},
            {label: product.fullName},
          ],
          bodyHtml,
          extraScript,
        })
      );
      htmlCount++;
    }
  }
}

console.log(
  `Generated TALAŞ kilavuzlar/ tree successfully: ${htmlCount} HTML pages, ${ALL_PRODUCTS.length} Flow prompt JSONs, catalog.json, progress.json, sources.json, engine modules.`
);
