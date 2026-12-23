import {useState} from 'react';
import {ArrowLeft, ArrowRight, Check, Copy, ExternalLink, FileCode2, Play, ShieldAlert} from 'lucide-react';
import {STATUS_LABELS_TR, type ProductEntry} from '../data/catalog';
import {resolveSimulationProfile} from '../engine/machineSimulationEngine';

interface ProductRoadmapViewProps {
  product: ProductEntry;
  onBack: () => void;
  onOpenBoschGts254: () => void;
}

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

export function ProductRoadmapView({
  product,
  onBack,
  onOpenBoschGts254,
}: ProductRoadmapViewProps) {
  const [selectedAngle, setSelectedAngle] = useState(FLOW_ANGLES[6]);
  const [copied, setCopied] = useState(false);
  const simProfile = resolveSimulationProfile(product);

  const flowPrompt = `Create a highly realistic industrial product visualization of ${product.fullName} using the supplied reference photographs. Maintain the original proportions, geometry, material properties, color scheme, controls, safety guards and visible mechanical components. Neutral studio environment, soft diffused lighting, orthographic ${selectedAngle}, physically accurate industrial materials, high-resolution product photography, consistent scale and orientation. Do not invent buttons, accessories, labels or mechanical components. Preserve technical consistency across all views.`;

  const handleCopyPrompt = () => {
    navigator.clipboard?.writeText(flowPrompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F0E8] text-[#222321]">
      <header className="sticky top-0 z-20 bg-[#F4F0E8]/95 border-b border-[#222321]/12">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#30312E] hover:text-[#222321] whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kataloğa Dön</span>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#555752]">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">/</span>
            <span>{product.typeName}</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#222321] font-medium">{product.fullName}</span>
          </div>

          <a
            href={`/${product.relativeHtmlPath}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#222321]/20 text-xs font-medium text-[#222321] hover:bg-[#EBE5D8] whitespace-nowrap"
          >
            <span>Bağımsız HTML</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        {/* Product Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#222321]/12">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#575954]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#222321]">
                <span
                  className="w-2.5 h-2.5 rounded-xs inline-block"
                  style={{backgroundColor: product.palette.primary}}
                />
                {product.brand} {product.brandLine}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.typeName}</span>
              <span aria-hidden="true">·</span>
              <span>Seviye: {product.learningLevel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#79543B]">{STATUS_LABELS_TR[product.status]}</span>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl text-[#222321] tracking-tight">
              {product.fullName}
            </h1>
            <p className="text-base text-[#4A4C47] max-w-2xl leading-relaxed">{product.summary}</p>
          </div>

          <button
            type="button"
            onClick={onOpenBoschGts254}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#222321] text-[#F4F0E8] text-sm font-medium hover:bg-[#30312E] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Tamamlanmış 3B Referansı İncele: Bosch GTS 254</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        {/* Honest Status Banner + Shared Universal Simulation Engine Spec */}
        <section className="bg-[#222321] text-[#F4F0E8] rounded-lg p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-mono text-[#D69A4A]">
              DURUM: {product.status} · TEKNİK DOĞRULAMA BEKLENİYOR
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#F4F0E8]">
              Özgün 3B Geometri ve Resmi Kılavuz Doğrulaması Sırada
            </h2>
            <p className="text-sm text-[#F4F0E8]/78 leading-relaxed">
              Bu cihazın bağımsız HTML sayfası, marka malzeme paleti, 10 açılı Google Flow referans
              promptları ve ortak çalışma animasyonu profili hazırlandı. 3B modeli eklendiğinde “Dene ve
              Çalıştır” simülasyon motoruna doğrudan bağlanacaktır.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`./${product.relativeHtmlPath.replace(/^\/+/, '')}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#D69A4A] text-[#222321] text-xs font-semibold hover:bg-[#E1AA5D]"
              >
                <FileCode2 className="w-4 h-4" />
                <span>{product.relativeHtmlPath}</span>
              </a>
              <a
                href={`./kilavuzlar/assets/flow-prompts/${product.slug}.json`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#F4F0E8]/20 text-xs text-[#F4F0E8] hover:border-[#D69A4A]"
              >
                <span>Flow Prompt JSON Dosyası</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#30312E] rounded-lg p-5 border border-[#F4F0E8]/12 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#D69A4A]">
              <Play className="w-3.5 h-3.5" />
              <span>Ortak Çalışma Motoru Profili</span>
            </div>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#F4F0E8]">{simProfile.labelTr}</div>
              <p className="text-xs text-[#F4F0E8]/75 leading-relaxed">{simProfile.descriptionTr}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F4F0E8]/12">
              {[
                {label: 'Ana Gövde', hex: product.palette.primary},
                {label: 'Yapısal', hex: product.palette.secondary},
                {label: 'Vurgu', hex: product.palette.accent},
              ].map((sw) => (
                <div key={sw.label} className="space-y-1">
                  <div
                    className="h-8 rounded border border-[#F4F0E8]/15"
                    style={{backgroundColor: sw.hex}}
                  />
                  <div className="text-[11px] font-mono text-[#F4F0E8]/60">{sw.hex}</div>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-[#F4F0E8]/12 text-xs text-[#F4F0E8]/75">
              Döngü süresi: <span className="font-mono">{simProfile.durationSec.toFixed(1)} sn</span> ·
              İşlemler: {product.operations.join(', ')}
            </div>
          </div>
        </section>

        {/* Google Flow Multi-Angle Industrial Visualization Prompt Specification */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl text-[#222321]">
                Google Flow Görsel Referans Üretim Promptu
              </h2>
              <p className="text-sm text-[#575954] mt-1">
                10 standart endüstriyel açı için hazırlanmış tutarlı stüdyo promptu. Görseller teknik
                doğruluk kaynağı değil, modelleme referansıdır.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#222321]/20 text-xs font-medium text-[#222321] hover:bg-[#EBE5D8] self-start"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#526B46]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Prompt Kopyalandı' : 'Promptu Kopyala'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FLOW_ANGLES.map((angle) => (
              <button
                key={angle}
                type="button"
                onClick={() => setSelectedAngle(angle)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  selectedAngle === angle
                    ? 'bg-[#222321] text-[#F4F0E8]'
                    : 'bg-[#EBE5D8] text-[#30312E] hover:bg-[#D8BE98]/55'
                }`}
              >
                {angle}
              </button>
            ))}
          </div>

          <pre className="bg-[#FAF8F3] border border-[#222321]/14 rounded-lg p-5 text-xs font-mono text-[#30312E] whitespace-pre-wrap leading-relaxed">
            {flowPrompt}
          </pre>

          <p className="text-xs text-[#5E605A] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#79543B] shrink-0" />
            <span>
              Düğme, kontrol, kilit, koruyucu ve hareket mesafesi bilgileri yalnızca resmi üretici
              kullanım kılavuzları ile doğrulandıktan sonra yayına alınır.
            </span>
          </p>
        </section>
      </main>
    </div>
  );
}
