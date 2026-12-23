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
    alt: 'Gerçek ahşap mobilya atölyesi: tezgâh, el aletleri ve talaş — verev geniş açı',
    caption: 'Fiziksel atölye',
  },
  {
    id: '02',
    src: './atolye-v2/site/acilis/SITE-ACILIS-02.jpg',
    alt: 'Aynı atölyede dizüstü bilgisayarda 3B mobilya planı ile üretim hazırlığı — geçiş karesi',
    caption: 'Atölyeden plana',
  },
  {
    id: '03',
    src: './atolye-v2/site/acilis/SITE-ACILIS-03.jpg',
    alt: 'Dijital CAD atölye ekranı: parça listesi ve 3B montaj, arka planda ahşap tezgâh',
    caption: 'Dijital CAD atölye',
  },
];

export const SITE_ACILIS_FALLBACK_SRC = './atolye-v2/sosyal/TK-01.jpg';