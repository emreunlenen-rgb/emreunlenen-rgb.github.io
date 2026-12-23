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

/** Sayfa yüklendiğinde gösterilecek rastgele slayt indeksi. */
export function pickRandomSiteAcilisSlideIndex(): number {
  return Math.floor(Math.random() * SITE_ACILIS_SLIDES.length);
}