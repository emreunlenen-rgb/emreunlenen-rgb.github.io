import {useCallback, useEffect, useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {
  getSiteAcilisSlideIndex,
  msUntilNextAcilisSlot,
  SITE_ACILIS_FALLBACK_SRC,
  SITE_ACILIS_SLIDES,
  type SiteAcilisSlide,
} from '../data/siteAcilis';

type SiteAcilisHeroProps = {
  className?: string;
  /** Kart içinde mi, tam genişlik şerit mi */
  variant?: 'band' | 'card';
  /** false: sabit aralık; true: yerel saat dilimine göre başla, sonraki dilime kadar bekle */
  syncToTimeOfDay?: boolean;
  autoAdvanceMs?: number;
};

function slideSrc(slide: SiteAcilisSlide, failed: Set<string>): string {
  return failed.has(slide.id) ? SITE_ACILIS_FALLBACK_SRC : slide.src;
}

export function SiteAcilisHero({
  className = '',
  variant = 'band',
  syncToTimeOfDay = true,
  autoAdvanceMs = 9000,
}: SiteAcilisHeroProps) {
  const [index, setIndex] = useState(() =>
    syncToTimeOfDay ? getSiteAcilisSlideIndex() : 0,
  );
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const count = SITE_ACILIS_SLIDES.length;
  const active = SITE_ACILIS_SLIDES[index]!;

  const go = useCallback(
    (delta: number) => {
      setIndex((i) => (i + delta + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!syncToTimeOfDay) return;
    let cancelled = false;
    let timer = 0;
    const arm = () => {
      setIndex(getSiteAcilisSlideIndex());
      timer = window.setTimeout(() => {
        if (!cancelled) arm();
      }, msUntilNextAcilisSlot());
    };
    arm();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [syncToTimeOfDay]);

  useEffect(() => {
    if (count <= 1 || syncToTimeOfDay) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => go(1), autoAdvanceMs);
    return () => window.clearInterval(timer);
  }, [autoAdvanceMs, count, go, syncToTimeOfDay]);

  const shellClass =
    variant === 'band'
      ? 'relative w-full aspect-video max-h-[min(52vh,540px)] bg-[#131C18]'
      : 'relative w-full aspect-video min-h-[280px] bg-[#2B2C29] rounded-lg overflow-hidden border border-[#222321]/12';

  return (
    <section
      className={`${shellClass} ${className}`}
      aria-roledescription="carousel"
      aria-label="Açılış görseli"
    >
      <img
        key={active.id}
        src={slideSrc(active, failedIds)}
        alt={active.alt}
        className="absolute inset-0 w-full h-full object-cover"
        onError={() => {
          setFailedIds((prev) => {
            if (prev.has(active.id)) return prev;
            const next = new Set(prev);
            next.add(active.id);
            return next;
          });
        }}
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none"
        aria-hidden
      />
      <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-white pointer-events-none">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#E5B869]/95">
            Açılış görseli · {index + 1}/{count}
          </p>
          <p className="text-sm sm:text-base font-semibold drop-shadow-sm">{active.caption}</p>
        </div>
      </div>
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/45 hover:bg-black/60 text-white border border-white/15 cursor-pointer"
            aria-label="Önceki açılış görseli"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/45 hover:bg-black/60 text-white border border-white/15 cursor-pointer"
            aria-label="Sonraki açılış görseli"
          >
            <ChevronRight className="w-5 h-5" aria-hidden />
          </button>
          <div
            className="absolute bottom-3 right-4 flex gap-1.5 pointer-events-auto"
            role="tablist"
            aria-label="Açılış slaytları"
          >
            {SITE_ACILIS_SLIDES.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${slide.caption} (${i + 1})`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === index ? 'w-7 bg-[#E5B869]' : 'w-2 bg-white/50 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}