import {useState} from 'react';
import {
  pickRandomSiteAcilisSlideIndex,
  SITE_ACILIS_FALLBACK_SRC,
  SITE_ACILIS_SLIDES,
  type SiteAcilisSlide,
} from '../data/siteAcilis';

type SiteAcilisHeroProps = {
  className?: string;
  /** Kart içinde mi, tam genişlik şerit mi */
  variant?: 'band' | 'card';
  /** Alt yazıyı göster */
  showCaption?: boolean;
};

function slideSrc(slide: SiteAcilisSlide, failed: boolean): string {
  return failed ? SITE_ACILIS_FALLBACK_SRC : slide.src;
}

export function SiteAcilisHero({
  className = '',
  variant = 'band',
  showCaption = false,
}: SiteAcilisHeroProps) {
  const [index] = useState(() => pickRandomSiteAcilisSlideIndex());
  const [loadFailed, setLoadFailed] = useState(false);
  const active = SITE_ACILIS_SLIDES[index]!;

  const shellClass =
    variant === 'band'
      ? 'relative w-full aspect-video max-h-[min(52vh,540px)] bg-[#131C18]'
      : 'relative w-full aspect-video min-h-[280px] bg-[#2B2C29] rounded-lg overflow-hidden border border-[#222321]/12';

  return (
    <section className={`${shellClass} ${className}`} aria-label="Açılış görseli">
      <img
        src={slideSrc(active, loadFailed)}
        alt={active.alt}
        className="absolute inset-0 w-full h-full object-cover"
        onError={() => setLoadFailed(true)}
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none"
        aria-hidden
      />
      {showCaption && (
        <div className="absolute bottom-3 left-4 right-4 text-white pointer-events-none">
          <p className="text-sm sm:text-base font-semibold drop-shadow-sm">{active.caption}</p>
        </div>
      )}
    </section>
  );
}