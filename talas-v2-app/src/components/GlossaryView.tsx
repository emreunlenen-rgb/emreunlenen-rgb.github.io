import {useMemo, useState} from 'react';
import {BookOpen, Search} from 'lucide-react';

interface GlossaryTerm {
  id: string;
  term: string;
  english?: string;
  category: 'Kesim' | 'Ölçü' | 'Birleştirme' | 'Ahşap' | 'Yüzey' | 'Güvenlik';
  short: string;
  example: string;
}

const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'kerf',
    term: 'Kerf (Testere İzi)',
    english: 'Saw Kerf',
    category: 'Kesim',
    short: 'Testere bıçağının kesim sırasında ahşaptan talaş olarak kopardığı et kalınlığıdır. Tezgâh ve daire testerelerde genellikle 3 mm’dir.',
    example: '1000 mm tahtadan 400 mm net parça kestiğinde 3 mm talaş gider; geriye 597 mm kalır.',
  },
  {
    id: 'lif-yonu',
    term: 'Lif Yönü (Damar)',
    english: 'Wood Grain',
    category: 'Ahşap',
    short: 'Ağacın büyüme yönündeki lif dizilimidir. Planya, freze ve zımpara daima lif yönünde yapılır; ahşap neme göre lif yönüne dik genişler.',
    example: 'Masa tablasında lifler uzun kenar boyunca uzanır; enine genleşme payı bırakılır.',
  },
  {
    id: 'kavela',
    term: 'Kavela',
    english: 'Dowel',
    category: 'Birleştirme',
    short: 'İki ahşap parçayı dıştan vida göstermeden birleştiren oluklu silindirik masif çubuktur (en yaygın: Ø8 × 40 mm).',
    example: 'Ø8×40 mm kavela için karşılıklı 20–22 mm kör delik açılır ve 2 mm tutkal boşluğu bırakılır.',
  },
  {
    id: 'kor-delik',
    term: 'Kör Delik',
    english: 'Blind Hole',
    category: 'Birleştirme',
    short: 'Ahşabı boydan boya delmeden belirli bir derinlikte duran deliktir. Derinlik stoperi veya matkap ucu bandı ile kontrol edilir.',
    example: '18 mm yan panele kavela için 13 mm derinliğinde kör delik açılır; arka yüzden çıkmaz.',
  },
  {
    id: 'gonye',
    term: 'Gönye (90°)',
    english: 'Square / 90°',
    category: 'Ölçü',
    short: 'İki kenarın veya yüzeyin tam 90° dik açı oluşturmasıdır. Mobilyanın sallanmaması ve çekmecelerin takılmaması için şarttır.',
    example: 'Çerçeveyi işkenceyle sıktıktan sonra iki köşegeni ölç; eşitse tam 90° gönyededir.',
  },
  {
    id: 'verev',
    term: 'Verev Kesim (45° / Açılı)',
    english: 'Miter / Bevel Cut',
    category: 'Kesim',
    short: 'Parçanın 90° dışında açılı (ör. 45° çerçeve köşesi veya 7° tabure ayağı) kesilmesidir.',
    example: 'Resim çerçevesinin dört köşesi 45° verev kesilerek uç damar gizlenir.',
  },
  {
    id: 'capraz-kontrol',
    term: 'Çapraz Kontrol (Köşegen)',
    english: 'Diagonal Check',
    category: 'Ölçü',
    short: 'Dikdörtgen bir çerçevenin sol üst–sağ alt (AC) ile sağ üst–sol alt (BD) köşegen uzunluklarının karşılaştırılmasıdır.',
    example: '|AC − BD| = 0 mm ise çerçeve kusursuz dik açıdadır.',
  },
  {
    id: 'yarma-kamasi',
    term: 'Yarma Kaması',
    english: 'Riving Knife',
    category: 'Güvenlik',
    short: 'Tezgâh testere bıçağının hemen arkasında duran çelik kanattır. Kesilen ahşabın bıçağı sıkıştırıp geri tepmesini (kickback) önler.',
    example: 'Yarma kaması asla sökülmez; bıçakla aynı eksende ve 2–3 mm arkasında ayarlanır.',
  },
  {
    id: 'paralel-dayama',
    term: 'Paralel Dayama',
    english: 'Rip Fence',
    category: 'Kesim',
    short: 'Tezgâh testerede bıçağa tam paralel kilitlenen kılavuz raydır. Uzun boyuna (rip) şerit kesimlerinde kullanılır.',
    example: '2440×1220 mm plakadan 225 mm genişliğinde düz şerit kesmek için dayama 225 mm’ye kilitlenir.',
  },
  {
    id: 'itme-cubugu',
    term: 'İtme Çubuğu',
    english: 'Push Stick',
    category: 'Güvenlik',
    short: 'Dar parçaları tezgâh testere veya freze bıçağından geçirirken elleri bıçaktan güvenli mesafede tutan yardımcı saptır.',
    example: '120 mm’den dar tüm şerit kesimlerinde itme çubuğu kullanmak zorunludur.',
  },
  {
    id: 'kuru-prova',
    term: 'Kuru Prova',
    english: 'Dry Fit',
    category: 'Birleştirme',
    short: 'Tutkal sürmeden önce tüm parçaları kavela ve işkencelerle birleştirip ölçü ve gönyeyi test etmektir.',
    example: 'Tutkal kuruduktan sonra geri dönüş yoktur; 2 dakikalık kuru prova tüm hataları önceden yakalar.',
  },
  {
    id: 'pafta',
    term: 'Levha Paftası (Kesim Planı)',
    english: 'Cut List / Nesting',
    category: 'Ölçü',
    short: 'Büyük ham plakadan (ör. 2440×1220 mm) tüm parçaların 3 mm kerf payı düşülerek en az fireyle nasıl kesileceğini gösteren haritadır.',
    example: '0–0 mm sol üst köşeden başlayarak 0–430 mm, +3 mm kerf, 433–828 mm şeklinde işaretlenir.',
  },
  {
    id: 'ray-payi',
    term: 'Ray Payı (Çekmece Boşluğu)',
    english: 'Drawer Slide Clearance',
    category: 'Ölçü',
    short: 'Teleskopik çekmece raylarının çalışabilmesi için dolap iç genişliğinden her iki yanda bırakılan boşluktur (genellikle 2 × 12,5 = 25 mm).',
    example: '500 mm dolap iç açıklığında çekmece kutusunun dış genişliği 500 − 25 = 475 mm olur.',
  },
  {
    id: 'zivana',
    term: 'Zıvana (Mortise & Tenon)',
    english: 'Mortise & Tenon',
    category: 'Birleştirme',
    short: 'Bir parçanın ucundaki çıkıntının (erkek zıvana) diğer parçadaki yuvaya (dişi yuva) geçmesiyle oluşan en sağlam geleneksel ahşap birleşimidir.',
    example: 'Sandalye ve masa ayak–kayıt bağlantılarında yüksek yük dayanımı sağlar.',
  },
  {
    id: 'lamba-kanal',
    term: 'Lamba ve Kanal',
    english: 'Rabbet & Dado',
    category: 'Birleştirme',
    short: 'Ahşabın kenarına açılan basamaklı yuvaya lamba, yüzeyin ortasına açılan oyuğa ise kanal denir.',
    example: 'Dolap arkalığı kenardaki lambaya, çekmece tabanı ise yan parçalardaki kanala oturur.',
  },
  {
    id: 'pah',
    term: 'Pah Kırma',
    english: 'Chamfer',
    category: 'Yüzey',
    short: 'Keskin 90° ahşap köşelerin freze veya zımpara ile 45° hafifçe yumuşatılmasıdır; kıymıklanmayı ve darbe ezilmesini önler.',
    example: 'Masa tablası kenarlarına 2 mm pah kırıldığında dokunuş çok daha konforlu olur.',
  },
  {
    id: 'kum-grit',
    term: 'Zımpara Kumu (Grit)',
    english: 'Sandpaper Grit',
    category: 'Yüzey',
    short: 'Zımpara kâğıdındaki aşındırıcı tanecik inceliğidir. Sayı büyüdükçe yüzey pürüzsüzleşir (80 kaba → 120 orta → 180/240 ince).',
    example: 'Yağ veya vernik öncesi 120 → 180 → 240 kum sırasıyla lif yönünde zımparalanır.',
  },
  {
    id: 'planya-kalinlik',
    term: 'Planya ve Kalınlık',
    english: 'Jointer & Planer',
    category: 'Ahşap',
    short: 'Planya ham tahtanın bir yüzünü ve kenarını tam düz/gönyeli referans haline getirir; kalınlık makinesi ise karşı yüzü tam paralel ve eşit kalınlığa indirir.',
    example: '22 mm ham kereste önce planyada düzlenir, sonra kalınlıkta tam 18 mm’ye çekilir.',
  },
  {
    id: 'kur-suresi',
    term: 'Kür Süresi',
    english: 'Curing Time',
    category: 'Yüzey',
    short: 'Tutkalın, doğal yağın veya verniğin kimyasal olarak tam sertliğine ulaşması için gereken bekleme süresidir.',
    example: 'PVA ahşap tutkalı 30–45 dakikada işkenceden çıkarılır, tam yük dayanımına 24 saatte ulaşır.',
  },
  {
    id: 'masif-kontrplak',
    term: 'Masif · Kontrplak · MDF',
    english: 'Solid Wood vs. Plywood / MDF',
    category: 'Ahşap',
    short: 'Masif doğal kesilmiş ağaçtır; kontrplak çapraz yapıştırılmış ince ahşap katmanlarıdır (çalışmaz); MDF ise preslenmiş lif levhadır (boyaya idealdir).',
    example: 'Huş kontrplak sağlam ve stabildir; masif meşe/ceviz doğal doku ve ömürlük dayanım sunar.',
  },
];

const CATEGORIES = ['Tümü', 'Kesim', 'Ölçü', 'Birleştirme', 'Ahşap', 'Yüzey', 'Güvenlik'] as const;

export function GlossaryView() {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<(typeof CATEGORIES)[number]>('Tümü');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return GLOSSARY_TERMS.filter((item) => {
      if (activeCat !== 'Tümü' && item.category !== activeCat) return false;
      if (!q) return true;
      return (
        item.term.toLocaleLowerCase('tr-TR').includes(q) ||
        (item.english && item.english.toLowerCase().includes(q)) ||
        item.short.toLocaleLowerCase('tr-TR').includes(q) ||
        item.example.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [query, activeCat]);

  return (
    <div className="w-full">
      {/* Full-bleed crisp editorial banner */}
      <section className="w-full bg-[#1C2A24] text-[#FAF8F3] border-b border-[#222321]/10">
        <div
          className="h-2.5 w-full opacity-55"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #D69A4A 0px, #D69A4A 1px, transparent 1px, transparent 12px)',
          }}
        />
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#E5B869]">
              <BookOpen className="w-4 h-4" />
              <span>Marangozluk Terimler Sözlüğü · {GLOSSARY_TERMS.length} Temel Kavram</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Kerf, kavela, gönye ve atölye dili tek yerde.
            </h1>
            <p className="text-base text-[#D3DDD7]">
              Ahşap işçiliğinde karşılaştığın tüm teknik terimleri sade açıklamalar ve gerçek ölçü örnekleriyle keşfet.
            </p>
          </div>

          <div className="relative w-full lg:w-96 shrink-0">
            <Search className="w-4 h-4 text-[#6B6E68] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Terim ara (ör. kerf, kavela, gönye)…"
              aria-label="Terim ara"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-[#222321] text-sm placeholder:text-[#7A7D76] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#D69A4A]"
            />
          </div>
        </div>
      </section>

      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-8 space-y-6">
        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {CATEGORIES.map((cat) => {
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                    : 'bg-white text-[#353733] border-[#222321]/14 hover:border-[#D69A4A]'
                }`}
              >
                {cat}
              </button>
            );
          })}
          <span className="ml-auto text-sm text-[#595B55] font-medium">
            {filtered.length} terim gösteriliyor
          </span>
        </div>

        {/* Terms Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#222321]/10 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#222321]">Aradığın terim bulunamadı.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCat('Tümü');
              }}
              className="px-4 py-2 rounded-lg bg-[#1C2A24] text-white text-sm font-semibold cursor-pointer"
            >
              Filtreyi Temizle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl bg-white border border-[#222321]/12 p-6 space-y-3 hover:border-[#D69A4A] hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F0E8] text-[#79543B] text-xs font-semibold">
                      {item.category}
                    </span>
                    {item.english && (
                      <span className="text-xs font-mono text-[#7A7D76]">{item.english}</span>
                    )}
                  </div>
                  <h2 className="font-editorial text-xl font-bold text-[#222321]">{item.term}</h2>
                  <p className="text-sm sm:text-[15px] text-[#353733] leading-relaxed">
                    {item.short}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#222321]/10 text-sm text-[#4A5A52] bg-[#F8F7F4] -mx-6 -mb-6 px-6 py-3.5 rounded-b-2xl">
                  <strong className="text-[#1C2A24]">Örnek:</strong> {item.example}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
