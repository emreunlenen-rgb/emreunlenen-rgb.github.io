import {ArrowRight, ExternalLink, Wrench} from 'lucide-react';
import {
  EXPERIENCE_MODES,
  getExperienceMeta,
  getRecommendedDevices,
  type ExperienceMode,
} from '../engine/experienceStore';
import type {UstalikState} from '../engine/ustalikStore';
import {ProductThumbnail} from './ProductThumbnail';
import {getNeutralDeviceInfo} from '../data/brandNeutral';

interface FurnitureLibraryViewProps {
  ustalik: UstalikState;
  experienceMode: ExperienceMode;
  onChangeExperienceMode?: (mode: ExperienceMode) => void;
  onSendToWorkbench: (modelId: string) => void;
  onOpenTool: (productSlug: string) => void;
}

export function FurnitureLibraryView({
  experienceMode,
  onChangeExperienceMode,
  onOpenTool,
}: FurnitureLibraryViewProps) {
  const expMeta = getExperienceMeta(experienceMode);
  const recs = [
    {label: 'Kesim İçin Önerilen', rec: getRecommendedDevices('kesim', experienceMode)[0]},
    {label: 'Delme & Birleştirme İçin', rec: getRecommendedDevices('delme', experienceMode)[0]},
    {label: 'Zımpara & Yüzey İçin', rec: getRecommendedDevices('zimpara', experienceMode)[0]},
  ].filter((x): x is {label: string; rec: NonNullable<typeof x.rec>} => Boolean(x.rec));

  return (
    <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Mode-Matched 108-Device Recommendations Strip */}
      <section className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#79543B]">
              {expMeta.title} · Mobilya Üretimi İçin Önerilen Cihazlar
            </div>
            <h1 className="text-2xl font-bold text-[#222321] mt-0.5">
              Gerçekçi Ahşap 3B Mobilya Kütüphanesi (21 Model)
            </h1>
            <p className="text-sm text-[#4A4C47] mt-0.5">
              Büyük plakadan kesim, iki düzlemli cm/mm tezgâh cetveli, gerçekçi ahşap dokuları ve 9 aşamalı 3B montaj.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {onChangeExperienceMode && (
              <div className="flex items-center gap-1 bg-[#EAE6DC] p-1 rounded-lg">
                {EXPERIENCE_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeExperienceMode(m.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      experienceMode === m.id
                        ? 'bg-[#222321] text-[#F4F0E8]'
                        : 'text-[#4A4C47] hover:text-[#222321]'
                    }`}
                  >
                    {m.shortTitle}
                  </button>
                ))}
              </div>
            )}
            <a
              href="./atolye-v2/index.html?embed=library"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#222321]/20 text-xs font-semibold text-[#222321] hover:bg-[#EAE6DC]"
            >
              <span>Tam Ekran Aç</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {recs.map(({label, rec}) => {
            const neutral = getNeutralDeviceInfo(rec.product);
            return (
            <div
              key={label + rec.product.slug}
              className="p-3 rounded-lg bg-[#F5F2EC] border border-[#222321]/10 flex items-center gap-3"
            >
              <div className="w-24 shrink-0">
                <ProductThumbnail product={rec.product} allowQuickUpload={false} />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[11px] font-semibold text-[#79543B] flex items-center gap-1">
                  <Wrench className="w-3 h-3" />
                  <span>{label}</span>
                </div>
                <div className="text-sm font-bold text-[#222321] truncate">
                  {neutral.title}
                </div>
                <p className="text-xs text-[#4A4C47] line-clamp-2 leading-snug">
                  {rec.reasonTr}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenTool(rec.product.slug)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#222321] hover:text-[#79543B] cursor-pointer pt-0.5"
                >
                  <span>3B Kılavuzu İncele</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
          })}
        </div>
      </section>

      {/* Restored Authentic Realistic-Wood 3D Furniture & 9-Step Assembly Studio */}
      <section className="rounded-xl overflow-hidden border border-[#222321]/15 bg-[#F5F2EC] shadow-sm">
        <iframe
          src="./atolye-v2/index.html?embed=library"
          title="TALAŞ Gerçekçi Ahşap 3B Mobilya Kütüphanesi ve 9 Aşamalı Montaj Atölyesi"
          className="w-full border-0 block"
          style={{height: '82vh', minHeight: '680px'}}
        />
      </section>
    </div>
  );
}
