import {useEffect, useMemo, useState} from 'react';
import {BookOpen, Search} from 'lucide-react';
import {GLOSSARY_TERMS} from '../data/glossaryTerms';
import {GlossaryTermVisual} from './GlossaryTermVisual';

const CATEGORIES = ['Tümü', 'Kesim', 'Ölçü', 'Birleştirme', 'Ahşap', 'Yüzey', 'Güvenlik'] as const;

export function GlossaryView({
  initialQuery = '',
  reduceMotion = false,
}: {
  initialQuery?: string;
  reduceMotion?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [activeCat, setActiveCat] = useState<(typeof CATEGORIES)[number]>('Tümü');

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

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
              Her terimin animasyonlu görsel karşılığı, sade açıklaması ve gerçek ölçü örneği bir arada — kerf’ten kür süresine.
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
                className="rounded-2xl bg-white border border-[#222321]/12 p-6 space-y-3 hover:border-[#D69A4A] hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <GlossaryTermVisual id={item.id} label={item.visualCaption} reduceMotion={reduceMotion} />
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
