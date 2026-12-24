/** Sözlük görselleri — sabit JPEG: `public/atolye-v2/sozluk/still/` (kaynak: Veo poster kareleri) */

export interface GlossaryAnimItem {
  id: string;
  term: string;
  category: string;
  poster: string;
  video: string;
}

export const GLOSSARY_ANIM = {
  version: 1,
  aspectRatio: '16:10' as const,
  clipDurationSec: 4,
  items: [
    {id: 'kerf', term: 'Kerf (Testere İzi)', category: 'Kesim', poster: 'poster/kerf.jpg', video: 'kerf.mp4'},
    {id: 'lif-yonu', term: 'Lif Yönü (Damar)', category: 'Ahşap', poster: 'poster/lif-yonu.jpg', video: 'lif-yonu.mp4'},
    {id: 'kavela', term: 'Kavela', category: 'Birleştirme', poster: 'poster/kavela.jpg', video: 'kavela.mp4'},
    {id: 'kor-delik', term: 'Kör Delik', category: 'Birleştirme', poster: 'poster/kor-delik.jpg', video: 'kor-delik.mp4'},
    {id: 'gonye', term: 'Gönye (90°)', category: 'Ölçü', poster: 'poster/gonye.jpg', video: 'gonye.mp4'},
    {id: 'verev', term: 'Verev Kesim (45°)', category: 'Kesim', poster: 'poster/verev.jpg', video: 'verev.mp4'},
    {id: 'capraz-kontrol', term: 'Çapraz Kontrol (Köşegen)', category: 'Ölçü', poster: 'poster/capraz-kontrol.jpg', video: 'capraz-kontrol.mp4'},
    {id: 'yarma-kamasi', term: 'Yarma Kaması', category: 'Güvenlik', poster: 'poster/yarma-kamasi.jpg', video: 'yarma-kamasi.mp4'},
    {id: 'paralel-dayama', term: 'Paralel Dayama', category: 'Kesim', poster: 'poster/paralel-dayama.jpg', video: 'paralel-dayama.mp4'},
    {id: 'itme-cubugu', term: 'İtme Çubuğu', category: 'Güvenlik', poster: 'poster/itme-cubugu.jpg', video: 'itme-cubugu.mp4'},
    {id: 'kuru-prova', term: 'Kuru Prova', category: 'Birleştirme', poster: 'poster/kuru-prova.jpg', video: 'kuru-prova.mp4'},
    {id: 'pafta', term: 'Levha Paftası (Kesim Planı)', category: 'Ölçü', poster: 'poster/pafta.jpg', video: 'pafta.mp4'},
    {id: 'ray-payi', term: 'Ray Payı (Çekmece Boşluğu)', category: 'Ölçü', poster: 'poster/ray-payi.jpg', video: 'ray-payi.mp4'},
    {id: 'zivana', term: 'Zıvana (Mortise & Tenon)', category: 'Birleştirme', poster: 'poster/zivana.jpg', video: 'zivana.mp4'},
    {id: 'lamba-kanal', term: 'Lamba ve Kanal', category: 'Birleştirme', poster: 'poster/lamba-kanal.jpg', video: 'lamba-kanal.mp4'},
    {id: 'pah', term: 'Pah Kırma', category: 'Yüzey', poster: 'poster/pah.jpg', video: 'pah.mp4'},
    {id: 'kum-grit', term: 'Zımpara Kumu (Grit)', category: 'Yüzey', poster: 'poster/kum-grit.jpg', video: 'kum-grit.mp4'},
    {id: 'planya-kalinlik', term: 'Planya ve Kalınlık', category: 'Ahşap', poster: 'poster/planya-kalinlik.jpg', video: 'planya-kalinlik.mp4'},
    {id: 'kur-suresi', term: 'Kür Süresi', category: 'Yüzey', poster: 'poster/kur-suresi.jpg', video: 'kur-suresi.mp4'},
    {
      id: 'masif-kontrplak',
      term: 'Masif · Kontrplak · MDF',
      category: 'Ahşap',
      poster: 'poster/masif-kontrplak.jpg',
      video: 'masif-kontrplak.mp4',
    },
  ] as GlossaryAnimItem[],
};

const byId = new Map(GLOSSARY_ANIM.items.map((i) => [i.id, i]));

export function getGlossaryAnim(id: string): GlossaryAnimItem | undefined {
  return byId.get(id);
}

/** Terim kartında kullanılan sabit görsel (.jpeg). */
export function glossaryStillImagePath(termId: string): string {
  return `still/${termId}.jpeg`;
}

export function glossaryAnimAssetUrl(relativePath: string): string {
  const path = `atolye-v2/sozluk/${relativePath.replace(/^\/+/, '')}`;
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL(path, document.baseURI).href;
  }
  const base = import.meta.env.BASE_URL || './';
  const root = base.endsWith('/') ? base : `${base}/`;
  return `${root}${path}`;
}