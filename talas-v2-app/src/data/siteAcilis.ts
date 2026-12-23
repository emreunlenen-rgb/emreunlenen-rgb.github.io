export type SiteAcilisSlide = {
  id: string;
  /** Public URL under Vite base (`./atolye-v2/...`) */
  src: string;
  alt: string;
  caption: string;
};

/** 16:9 site açılış görselleri — `public/atolye-v2/site/acilis/` */
export const SITE_ACILIS_SLIDES: SiteAcilisSlide[] = [
  {
    id: '01',
    src: './atolye-v2/site/acilis/SITE-ACILIS-01.jpg',
    alt: 'Geniş atölye içi: gerçek tezgâh ve aletler solda, dijital tel kafes CAD görünümü sağda — verev 16:9',
    caption: 'Atölye · dijital ikiz',
  },
  {
    id: '02',
    src: './atolye-v2/site/acilis/SITE-ACILIS-02.jpg',
    alt: 'Tezgâhta sandalye: solda teknik çizim ve ölçüler, sağda aydınlık gerçek marangoz atölyesi',
    caption: 'Plandan üretime',
  },
  {
    id: '03',
    src: './atolye-v2/site/acilis/SITE-ACILIS-03.jpg',
    alt: 'Meşe iş tezgâhı ve sandalye: fiziksel atölye ile tel kafes 3B modelin birleştiği geçiş görseli',
    caption: 'Gerçek atölye ↔ CAD',
  },
];

export const SITE_ACILIS_FALLBACK_SRC = './atolye-v2/sosyal/TK-01.jpg';

/**
 * Ziyaret anına göre hangi açılış görselinin öne çıkacağı (yerel saat, 8 saatlik dilimler).
 * 00:00–07:59 → 1 · 08:00–15:59 → 2 · 16:00–23:59 → 3
 */
export function getSiteAcilisSlideIndex(date: Date = new Date()): number {
  const hour = date.getHours();
  return Math.min(Math.floor(hour / 8), SITE_ACILIS_SLIDES.length - 1);
}

/** Bir sonraki 8 saatlik dilime kadar kalan süre (ms). */
export function msUntilNextAcilisSlot(date: Date = new Date()): number {
  const hour = date.getHours();
  const slotIndex = Math.floor(hour / 8);
  const nextBoundaryHour = (slotIndex + 1) * 8;
  const next = new Date(date);
  if (nextBoundaryHour >= 24) {
    next.setDate(next.getDate() + 1);
    next.setHours(0, 0, 0, 0);
  } else {
    next.setHours(nextBoundaryHour, 0, 0, 0);
  }
  return Math.max(30_000, next.getTime() - date.getTime());
}