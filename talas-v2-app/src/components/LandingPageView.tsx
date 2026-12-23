import {ArrowRight, BookOpen, Box, Camera, Compass, Layers, Smartphone, Sparkles} from 'lucide-react';
import {SiteAcilisHero} from './SiteAcilisHero';
import {EXPERIENCE_MODES, type ExperienceMode} from '../engine/experienceStore';

interface LandingPageViewProps {
  experienceMode: ExperienceMode;
  onSelectExperienceMode: (mode: ExperienceMode) => void;
  onNavigate: (target: 'ogren' | 'mobilya' | 'tasarla' | 'home' | 'sozluk') => void;
}

export function LandingPageView({
  experienceMode,
  onSelectExperienceMode,
  onNavigate,
}: LandingPageViewProps) {
  return (
    <div className="w-full bg-white text-[#1E201D]">
      <SiteAcilisHero variant="band" className="border-b border-[#1C2A24]/20" />

      {/* 1. VISUAL HERO — Full-Width, Airy, High-Impact, Minimal Text */}
      <section className="w-full bg-[#1C2A24] text-white overflow-hidden">
        <div
          className="h-2.5 w-full opacity-55"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #D69A4A 0px, #D69A4A 1px, transparent 1px, transparent 12px)',
          }}
        />
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#F3D89E]">
              <Sparkles className="w-4 h-4" />
              <span>Yapay Zeka Destekli 3B Marangozluk Stüdyosu</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl xl:text-6xl font-bold leading-[1.08] tracking-tight text-white">
              Kendi mobilyanı 3B planla, güvenle üret.
            </h1>

            <p className="text-base sm:text-lg text-[#D5E0D9] leading-relaxed max-w-xl">
              Ahşap işçiliğini görerek öğren, hazır mobilya modellerini veya evindeki boşluğu 3B prova et, telefonunla gerçek boyutunda odana yerleştir.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('mobilya')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#E5B869] hover:bg-[#D6A654] text-[#141D18] text-sm font-bold transition-transform hover:-translate-y-0.5 cursor-pointer shadow-md"
              >
                <span>Mobilyaları Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tasarla')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-sm font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#E5B869]" />
                <span>Fotoğraftan Tasarla</span>
              </button>
            </div>
          </div>

          {/* Right: Clean Visual Showcase Card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-[#131C18]">
              <img
                src="./atolye-v2/sosyal/TK-01.jpg"
                alt="TALAŞ 3B Ceviz Modern Kanepe ve İskandinav Atölye"
                className="w-full h-[300px] sm:h-[380px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121A16]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C2A24]/90 backdrop-blur border border-white/15 text-xs font-semibold text-white">
                    <Smartphone className="w-3.5 h-3.5 text-[#E5B869]" />
                    1:1 AR · Odanda Gör
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C2A24]/90 backdrop-blur border border-white/15 text-xs font-semibold text-white">
                    <Layers className="w-3.5 h-3.5 text-[#E5B869]" />
                    3 mm Kerf Paftası
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TALAŞ NASIL KULLANILIR? — 3 Büyük Görsel Adım */}
      <section className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#79543B]">
            3 Adımda TALAŞ
          </span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E201D]">
            Nasıl kullanılır?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Temelleri Öğren',
              desc: 'Kesmeyi, delmeyi, gönyeyi ve boyamayı gerçek oranlı çizimlerle kavra.',
              cta: 'Öğrenmeye Başla',
              target: 'ogren' as const,
              icon: Compass,
            },
            {
              step: '02',
              title: '3B Tasarla ve Prova Et',
              desc: 'Hazır mobilya modellerini incele ya da fotoğraf yükleyip kendi ölçüne göre plan çıkar.',
              cta: 'Mobilyalara Git',
              target: 'mobilya' as const,
              icon: Box,
            },
            {
              step: '03',
              title: 'Atölyede Üret',
              desc: '3 mm kerfli kesim paftasını, m³ maliyetini ve 3B makine kılavuzlarını kullan.',
              cta: 'Atölyeyi Aç',
              target: 'home' as const,
              icon: Layers,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.step}
                type="button"
                onClick={() => onNavigate(card.target)}
                className="group text-left rounded-2xl bg-[#F8F7F4] hover:bg-white border border-[#222321]/10 hover:border-[#D69A4A] p-7 space-y-4 transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-xl bg-[#1C2A24] text-[#E5B869] inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-mono text-sm font-bold text-[#79543B]">{card.step}</span>
                  </div>
                  <h3 className="font-editorial text-2xl font-bold text-[#1E201D]">{card.title}</h3>
                  <p className="text-sm sm:text-base text-[#4A4C47] leading-relaxed">{card.desc}</p>
                </div>
                <div className="pt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#1C2A24] group-hover:text-[#79543B]">
                  <span>{card.cta}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. ELİNDEKİ EKİPMAN DÜZEYİNİ SEÇ */}
      <section className="w-full bg-[#F8F7F4] border-y border-[#222321]/8">
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-12 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#79543B]">
                Kişiselleştirilmiş Deneyim
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E201D] mt-1">
                Elinde hangi aletler var?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sozluk')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C2A24] hover:text-[#79543B] cursor-pointer self-start sm:self-auto"
            >
              <BookOpen className="w-4 h-4 text-[#D69A4A]" />
              <span>Kerf, kavela nedir? Terimler Sözlüğü →</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {EXPERIENCE_MODES.map((m) => {
              const active = experienceMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectExperienceMode(m.id)}
                  className={`text-left p-6 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1C2A24] text-white border-[#1C2A24] shadow-md'
                      : 'bg-white text-[#1E201D] border-[#222321]/12 hover:border-[#D69A4A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-lg">{m.title}</span>
                    {active && (
                      <span className="text-xs font-bold text-[#E5B869] bg-white/10 px-2.5 py-1 rounded-full">
                        ✓ Seçili
                      </span>
                    )}
                  </div>
                  <p className={`text-sm mt-2 ${active ? 'text-[#D3DDD7]' : 'text-[#555752]'}`}>
                    {m.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
