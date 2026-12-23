import {useState} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {MASTERY_TIERS, MASTERY_TRACKS, type MasteryTrack} from '../data/masteryTracks';
import {
  EXPERIENCE_MODES,
  getExperienceMeta,
  getRecommendedDevices,
  type ExperienceMode,
  type WorkshopOperation,
} from '../engine/experienceStore';
import {completeMasteryTask, type UstalikState} from '../engine/ustalikStore';
import {InteractiveTechniqueDiagram} from './InteractiveTechniqueDiagram';
import {ProductThumbnail} from './ProductThumbnail';

interface SkillLesson {
  id: string;
  number: string;
  title: string;
  question: string;
  summary: string;
  operation: WorkshopOperation;
  linkedTrackId: MasteryTrack['id'];
  steps: string[];
  safetyRule: string;
}

const SKILL_LESSONS: SkillLesson[] = [
  {
    id: 'ahsap_lif',
    number: '01',
    title: 'Ahşap ve Lif Yönü',
    question: 'Lif yönü ve nem',
    summary:
      'Masif ahşap canlı bir malzemedir; neme göre enine genişler ve daralır. Lif yönünü okumak kıymıksız kesim, çatlamayan montaj ve pürüzsüz yüzeyin ilk kuralıdır.',
    operation: 'ahsap_lif',
    linkedTrackId: 'lif',
    steps: [
      'Tahtanın yüzeyindeki damar çizgilerinin yükseldiği yönü parmağınla ve gözle kontrol et.',
      'Rende, freze ve zımpara işlemlerini daima lif yönünde (damar boyunca) uygula.',
      'Kesim öncesi ahşap nemini ölç; iç mekân mobilyası için %8–12 aralığını hedefle.',
    ],
    safetyRule: 'Çatlak, gevşek budaklı veya yabancı metal (çivi/zımba) içeren keresteyi makineye sokma.',
  },
  {
    id: 'olcum',
    number: '02',
    title: 'Ölçme ve İşaretleme',
    question: 'Milimetrik ölçü ve kerf',
    summary:
      'Her testere bıçağı kendi kalınlığı kadar (genellikle 3 mm) ahşabı talaşa çevirir. Ölçüyü referans yüzünden almak ve kerfi artık tarafa bırakmak hatasız montaj sağlar.',
    operation: 'olcum',
    linkedTrackId: 'raf',
    steps: [
      'Tahtanın en düz kenarını "Referans Kenarı" olarak işaretle ve tüm ölçüleri buradan al.',
      'Net parça boyunu çiz, testere izini (3 mm kerf) çizginin artık tarafına konumlandır.',
      'Örnek kural: 1000 mm tahtadan 400 mm net parça kesildiğinde 1000 − 400 − 3 = 597 mm kalır.',
    ],
    safetyRule: 'Ölçü alırken veya bıçak yüksekliği ayarlarken makinenin fişini çek / aküsünü çıkar.',
  },
  {
    id: 'kesim',
    number: '03',
    title: 'Kesme',
    question: 'Düz, gönyeli ve 45°',
    summary:
      'Temiz bir kesim için doğru bıçak seçimi, sağlam işkence sabitlemesi ve kontrollü besleme hızı gerekir. 45° çerçeve köşelerinde çapraz uzunluk eşitliği kontrol edilir.',
    operation: 'kesim',
    linkedTrackId: 'cerceve',
    steps: [
      'İş parçasını kaymayacak şekilde tezgâha sabitle veya paralel dayamaya tam yasla.',
      'Bıçak tam devrine ulaşmadan ahşaba temas etme; itme çubuğuyla sabit hızda ilerle.',
      'Açılı (45° / 15°) kesimlerde önce hurda bir parçada deneme kesimi yapıp gönyeyle kontrol et.',
    ],
    safetyRule: 'Gözlük ve kulaklık tak; yarma kamasını ve bıçak koruyucuyu asla sökme, kesim hattında durma.',
  },
  {
    id: 'delme',
    number: '04',
    title: 'Delme ve Birleştirme',
    question: 'Kavela ve ray payı',
    summary:
      'Sağlam mobilya gizli birleşimlerde saklıdır. Kavela deliğinde 2 mm tutkal boşluğu bırakmak, çekmecede ray payını doğru düşmek montajı sorunsuz kılar.',
    operation: 'delme',
    linkedTrackId: 'kutu',
    steps: [
      'Delik merkezlerini biz veya kalemle işaretle; Ø8 mm kavela için kavela boyunun yarısı + 2 mm derinlik ayarla.',
      'Deliği tam 90° dik açmak için kavela şablonu veya sütunlu matkap kullan.',
      'Tutkal sürmeden önce tüm parçaları "kuru prova" ile birleştirip tam oturduğunu doğrula.',
    ],
    safetyRule: 'Delme sırasında küçük parçaları elinle tutma; mengene veya işkenceyle tezgâha sabitle.',
  },
  {
    id: 'yuzey',
    number: '05',
    title: 'Yüzey ve Montaj',
    question: 'Zımpara ve gönye',
    summary:
      'İyi bir yüzey hazırlığı mobilyaya karakterini verir. Kademeli zımpara, çapraz köşe gönye kontrolü ve ince katmanlı doğal yağ/vernik ile profesyonel sonuç elde edilir.',
    operation: 'yuzey',
    linkedTrackId: 'masa',
    steps: [
      'Zımparayı 120 → 180 → 240 kum sırasıyla lif yönünde uygula; her adımda tozu temizle.',
      'İşkence sıktıktan sonra iki çapraz köşeyi ölç; eşitse çerçeve tam 90° gönyededir.',
      'Doğal yağ veya su bazlı verniği kalın tek kat yerine 2–3 ince kat halinde uygula.',
    ],
    safetyRule: 'Zımpara ve püskürtme sırasında FFP2 toz/boya maskesi tak ve ortamı havalandır.',
  },
  {
    id: 'boyama',
    number: '06',
    title: 'Boyama ve Son Kat',
    question: 'Kat sayısı, yağ ve vernik',
    summary:
      'İnce ve eşit katmanlar ahşabı korurken doğal damarı ortaya çıkarır. Yüzey alanına göre sarfiyat (ml) ve katlar arası kuruma süresini doğru planla.',
    operation: 'yuzey',
    linkedTrackId: 'boyama',
    steps: [
      'Yüzeyi 220–240 kumla bitirip nemli bezle tozdan tamamen arındır.',
      'Doğal yağ veya su bazlı verniği lif yönünde ince 2–3 kat uygula.',
      'Katlar arası kuruma süresini bekle; gerekirse 320 kumla hafif ara zımpara yap.',
    ],
    safetyRule: 'Yağlı bezleri katlayıp çöpe atma (kendiliğinden tutuşabilir); açık havada düz kurut veya suya batır.',
  },
];

interface OgrenMasteryViewProps {
  ustalik: UstalikState;
  experienceMode: ExperienceMode;
  onChangeExperienceMode: (mode: ExperienceMode) => void;
  onOpenTool: (productSlug: string) => void;
  onGoToGuides: () => void;
}

export function OgrenMasteryView({
  ustalik,
  experienceMode,
  onChangeExperienceMode,
  onOpenTool,
  onGoToGuides,
}: OgrenMasteryViewProps) {
  const [activeLessonId, setActiveLessonId] = useState<string>(SKILL_LESSONS[2].id); // Kesme Nasıl Yapılır?
  const [selectedLevel, setSelectedLevel] = useState<number>(0);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    fieldResults: boolean[];
  } | null>(null);
  const [showHints, setShowHints] = useState(false);

  const lesson = SKILL_LESSONS.find((l) => l.id === activeLessonId) ?? SKILL_LESSONS[0];
  const track =
    MASTERY_TRACKS.find((t) => t.id === lesson.linkedTrackId) ?? MASTERY_TRACKS[0];
  const tier = MASTERY_TIERS[selectedLevel] ?? MASTERY_TIERS[0];
  const task = track.tasks[selectedLevel] ?? track.tasks[0];
  const taskKey = `${track.id}:${selectedLevel}`;
  const isCompleted = ustalik.completedTrackKeys.includes(taskKey);

  const recommended = getRecommendedDevices(lesson.operation, experienceMode);
  const expMeta = getExperienceMeta(experienceMode);

  const selectLesson = (id: string) => {
    setActiveLessonId(id);
    setSelectedLevel(0);
    setFeedback(null);
    setShowHints(false);
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const fieldResults = task.fields.map((f, idx) => {
      const raw = (inputs[`${taskKey}:${idx}`] ?? '').trim().replace(',', '.');
      const num = Number(raw);
      return raw !== '' && Number.isFinite(num) && Math.abs(num - f.answer) <= 0.05;
    });
    const allCorrect = fieldResults.every(Boolean);
    const prevAttempts = attempts[taskKey] ?? 0;
    setAttempts((prev) => ({...prev, [taskKey]: prevAttempts + 1}));

    if (allCorrect) {
      const isFirstTry = prevAttempts === 0;
      completeMasteryTask(
        track.id,
        selectedLevel,
        `${lesson.title} · ${tier.name} (${task.rowTitle})`,
        isFirstTry
      );
      setFeedback({
        ok: true,
        message: isFirstTry
          ? `Kusursuz! +${tier.tp} TP ve +25 TP ilk deneme bonusu Ustalık Defteri'ne işlendi.`
          : `Doğru hesaplama! +${tier.tp} TP Ustalık Defteri'ne kaydedildi.`,
        fieldResults,
      });
    } else {
      setFeedback({
        ok: false,
        message: 'Bazı ölçüler beklenen tolerans dışında. İpuçlarını açıp yeniden deneyebilirsin.',
        fieldResults,
      });
    }
  };

  const handleResetFields = () => {
    const next = {...inputs};
    task.fields.forEach((_, idx) => {
      delete next[`${taskKey}:${idx}`];
    });
    setInputs(next);
    setFeedback(null);
  };

  const totalCompleted = ustalik.completedTrackKeys.length;
  const totalTasks = MASTERY_TRACKS.length * MASTERY_TIERS.length;

  return (
    <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-8 space-y-8">
      {/* Full-Width Architectural Hero Band with Millimeter Ruler Edge */}
      <section className="rounded-2xl overflow-hidden bg-[#1C2A24] text-white shadow-sm">
        <div
          className="h-2.5 w-full opacity-55"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #D69A4A 0px, #D69A4A 1px, transparent 1px, transparent 12px)',
          }}
        />
        <div className="px-6 sm:px-10 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-white leading-tight">
            Kesmeyi, delmeyi ve birleştirmeyi öğren.
          </h1>

          <div className="flex items-center gap-4 bg-white/10 border border-white/15 rounded-xl px-5 py-3 shrink-0">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-[#F3D89E] tabular-nums">
                {totalCompleted}/{totalTasks}
              </span>
              <span className="text-sm text-[#D3DDD7]">uygulama</span>
            </div>
            <div className="h-7 w-px bg-white/20" />
            <button
              type="button"
              onClick={onGoToGuides}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#F3D89E] cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#E5B869]" />
              <span>Makine ve Alet Rehberi →</span>
            </button>
          </div>
        </div>
      </section>

      {/* 6 Core Woodworking Skill Selector */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {SKILL_LESSONS.map((item) => {
          const active = item.id === lesson.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectLesson(item.id)}
              className={`text-left p-4 rounded-lg border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-[#222321] text-[#F4F0E8] border-[#222321] shadow-sm'
                  : 'bg-[#FAF8F3] text-[#222321] border-[#222321]/12 hover:border-[#D69A4A]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-mono text-xs ${
                    active ? 'text-[#D69A4A]' : 'text-[#79543B]'
                  }`}
                >
                  {item.number}
                </span>
              </div>
              <div>
                <div className="font-bold text-base leading-snug">{item.title}</div>
                <div
                  className={`text-sm mt-1 line-clamp-2 ${
                    active ? 'text-[#D8BE98]' : 'text-[#555752]'
                  }`}
                >
                  {item.question}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Skill Lesson + Mode-Based 108 Device Recommendations */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: How-to & Safety */}
        <div className="lg:col-span-7 bg-[#F8F7F4] border border-[#222321]/10 rounded-2xl p-7 space-y-5">
          <div className="space-y-2">
            <div className="text-sm font-semibold tracking-wide text-[#79543B]">
              Ders {lesson.number} · {lesson.title}
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E201D] leading-snug">
              {lesson.question}
            </h2>
            <p className="text-base text-[#353733] leading-relaxed">{lesson.summary}</p>
          </div>

          <div className="space-y-3">
            <div className="text-sm font-semibold text-[#555752]">
              Adım Adım Uygulama Tekniği
            </div>
            <ol className="space-y-2.5">
              {lesson.steps.map((st, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3.5 bg-white border border-[#222321]/10 rounded-xl p-4 text-[15px] text-[#1E201D]"
                >
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[#1C2A24] text-white shrink-0">
                    0{idx + 1}
                  </span>
                  <span>{st}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FDF2F0] border border-[#C8232C]/20 text-sm text-[#6B1D17]">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#C8232C]" />
            <div>
              <strong>Güvenlik Sınırı:</strong> {lesson.safetyRule}
            </div>
          </div>
        </div>

        {/* Right: Mode-Specific Device Recommendations from 108 Catalog */}
        <div className="lg:col-span-5 bg-[#F8F7F4] border border-[#222321]/10 rounded-2xl p-7 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-xs font-mono text-[#79543B]">
                BU İŞLEMİ HANGİ CİHAZLA YAPABİLİRSİN?
              </div>
              <h3 className="font-semibold text-base text-[#222321] mt-0.5">
                {expMeta.title} Önerileri
              </h3>
            </div>
            <div className="flex items-center gap-1 bg-[#EAE6DC] p-1 rounded-md">
              {EXPERIENCE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeExperienceMode(m.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                    experienceMode === m.id
                      ? 'bg-[#222321] text-[#F4F0E8]'
                      : 'text-[#4A4C47] hover:text-[#222321]'
                  }`}
                >
                  {m.shortTitle}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {recommended.map(({product, reasonTr, tipTr}) => (
              <div
                key={product.slug}
                className="p-3 rounded-lg bg-[#F4F0E8] border border-[#222321]/12 space-y-2.5"
              >
                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-5">
                    <ProductThumbnail product={product} allowQuickUpload={false} />
                  </div>
                  <div className="col-span-7 space-y-1">
                    <div className="text-[11px] font-semibold text-[#79543B]">
                      {product.brand} · {product.typeName}
                    </div>
                    <div className="font-semibold text-sm text-[#222321]">
                      {product.fullName}
                    </div>
                    <p className="text-xs text-[#4A4C47] leading-snug">{reasonTr}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222321]/10">
                  <span className="text-[11px] text-[#595B55]">
                    <Wrench className="w-3 h-3 inline mr-1 text-[#79543B]" />
                    {tipTr}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenTool(product.slug)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#353733] shrink-0 cursor-pointer"
                  >
                    <span>3B Kılavuz</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Practice Exercise Linked to This Skill */}
      <section className="bg-[#F8F7F4] border border-[#222321]/10 rounded-2xl p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222321]/10">
          <div>
            <div className="text-xs font-semibold tracking-wide text-[#79543B]">
              Etkileşimli Ölçü ve İmalat Pratiği · {track.name}
            </div>
            <h3 className="font-editorial text-xl text-[#222321] mt-1">
              {task.rowTitle}
            </h3>
            <p className="text-sm text-[#353733] mt-1 leading-relaxed">{task.note}</p>
            <p className="text-sm font-medium text-[#79543B] mt-1.5">{task.specLine}</p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {MASTERY_TIERS.map((t, idx) => {
              const key = `${track.id}:${idx}`;
              const done = ustalik.completedTrackKeys.includes(key);
              const active = idx === selectedLevel;
              return (
                <button
                  key={t.level}
                  type="button"
                  onClick={() => {
                    setSelectedLevel(idx);
                    setFeedback(null);
                    setShowHints(false);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer border ${
                    active
                      ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                      : done
                        ? 'bg-[#E5EFE9] text-[#193830] border-[#32735E]/30'
                        : 'bg-[#F4F0E8] text-[#4A4C47] border-[#222321]/15'
                  }`}
                >
                  {done ? '✓ ' : ''}
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleCheck} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {task.fields.map((field, idx) => {
                const val = inputs[`${taskKey}:${idx}`] ?? '';
                const status = feedback ? feedback.fieldResults[idx] : null;
                return (
                  <label key={idx} className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#30312E]">
                      {field.label} ({field.unit})
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={val}
                      onChange={(e) =>
                        setInputs((prev) => ({...prev, [`${taskKey}:${idx}`]: e.target.value}))
                      }
                      placeholder={`Değer girin (${field.unit})`}
                      className={`w-full px-3 py-2.5 rounded-md bg-white border text-sm font-mono ${
                        status === true
                          ? 'border-[#2E7D5B] bg-[#EEF7F2]'
                          : status === false
                            ? 'border-[#C8232C] bg-[#FDF2F0]'
                            : 'border-[#222321]/20'
                      }`}
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#52634F] text-white text-sm font-semibold hover:bg-[#435240] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Ölçümü Doğrula (+{tier.tp} TP)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHints((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-[#222321]/20 text-xs font-medium text-[#222321] hover:bg-[#EAE6DC] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showHints ? 'İpuçlarını Gizle' : 'Formül / İpucu Göster'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetFields}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-md text-xs text-[#595B55] hover:text-[#222321] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Temizle</span>
              </button>
              {isCompleted && (
                <span className="text-xs font-semibold text-[#2E7D5B]">
                  ✓ Bu kademe tamamlandı
                </span>
              )}
            </div>

            {showHints && (
              <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/12 text-xs text-[#454742] space-y-1">
                <div className="font-semibold text-[#222321]">İpuçları:</div>
                {task.fields.map((f, i) => (
                  <div key={i}>• <strong>{f.label}:</strong> {f.hint}</div>
                ))}
              </div>
            )}

            {feedback && (
              <div
                role="status"
                className={`p-3.5 rounded-lg text-sm font-medium ${
                  feedback.ok
                    ? 'bg-[#E5EFE9] text-[#193830] border border-[#32735E]/30'
                    : 'bg-[#FBF0EC] text-[#7A2018] border border-[#C8232C]/25'
                }`}
              >
                {feedback.message}
              </div>
            )}
          </div>

          {/* Side-by-side Live Animated Technical Diagram */}
          <div className="lg:col-span-5">
            <InteractiveTechniqueDiagram
              trackId={track.id}
              task={task}
              rawValues={task.fields.map((_, idx) => inputs[`${taskKey}:${idx}`] ?? '')}
              fieldResults={feedback ? feedback.fieldResults : null}
              allCorrect={Boolean(feedback?.ok)}
            />
          </div>
        </form>
      </section>
    </div>
  );
}
