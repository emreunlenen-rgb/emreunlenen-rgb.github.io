import {useState} from 'react';
import {MessageSquare, Mic, MicOff, Send, Volume2, X} from 'lucide-react';
import {getExperienceMeta, type ExperienceMode} from '../engine/experienceStore';

interface DigitalTutorWidgetProps {
  experienceMode: ExperienceMode;
  activeContextLabel: string;
  placement?: 'left' | 'right';
}

const INJECTION_RE = /<\s*script\b|javascript\s*:|ignore\s+previous\s+instructions|system\s*prompt|reveal\s+api\s+key/i;

function computeTutorAnswer(rawQ: string, mode: ExperienceMode, contextLabel: string): {
  answer: string;
  source: string;
} {
  if (INJECTION_RE.test(rawQ)) {
    return {
      answer: 'Güvenlik filtresi: Yalnızca ahşap işçiliği, ölçü, açı, cihaz seçimi ve atölye güvenliği sorularını yanıtlayabilirim.',
      source: 'TALAŞ Güvenlik Politikası',
    };
  }
  const q = rawQ.toLowerCase();
  const exp = getExperienceMeta(mode);

  if (/yanlış\s*kestim|kısa\s*kestim|hata/.test(q)) {
    return {
      answer:
        'Önce makineyi güvenle durdur ve parçayı şerit metreyle gerçek milimetre olarak ölç. 2–3 mm fark varsa simetrik eş parçasını aynı ölçüye çekmek güvenli olabilir; yapısal birleşimi bozuyorsa yeniden kesim yapmalısın.',
      source: 'TALAŞ Hata Kurtarma Rehberi',
    };
  }
  if (/kesim|kerf|testere|nasıl\s*kes/.test(q)) {
    return {
      answer: `${exp.title} modunda her kesimde 3 mm testere izini (kerf) çizginin artık tarafına bırak (ör. 1000 − 400 − 3 = 597 mm). Parçayı mutlaka sabitle, gözlük ve kulaklık tak.`,
      source: `TALAŞ Kesim Rehberi · ${exp.shortTitle}`,
    };
  }
  if (/delik|kavela|matkap|birleştir/.test(q)) {
    return {
      answer:
        'Ø8×40 ahşap kavela için karşılıklı 22 mm derinlik (+2 mm tutkal boşluğu) aç. Delme öncesi merkezleri işaretle ve tutkal sürmeden önce mutlaka kuru prova yap.',
      source: 'TALAŞ Delme & Birleştirme Kılavuzu',
    };
  }
  if (/güvenlik|kkd|maske|gözlük/.test(q)) {
    return {
      answer:
        'Makine çalışırken koruyucu gözlük, kulak koruyucu ve FFP2 toz maskesi zorunludur. Bıçak koruyucuyu ve yarma kamasını asla sökme; makine çalışırken sesli sohbet yerine önce durdur.',
      source: 'TALAŞ Üretici Güvenlik Sınırı',
    };
  }
  return {
    answer: `Şu an "${contextLabel}" ekranındasın (${exp.title}). Kesim payı (kerf), kavela deliği, hata kurtarma veya güvenlik kuralları hakkında soru sorabilirsin.`,
    source: 'TALAŞ Dijital Usta · Bağlamlı Rehber',
  };
}

export function DigitalTutorWidget({
  experienceMode,
  activeContextLabel,
  placement = 'right',
}: DigitalTutorWidgetProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [reply, setReply] = useState<{answer: string; source: string}>({
    answer:
      'Merhaba! Kesim payı, kavela deliği, doğru cihaz seçimi veya "yanlış kestim ne yapabilirim?" gibi sorularını yazabilir ya da Bas-Konuş ile sorabilirsin.',
    source: 'TALAŞ Dijital Usta',
  });

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'tr-TR';
      window.speechSynthesis.speak(u);
    } catch {
      // ignore
    }
  };

  const handleAsk = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const res = computeTutorAnswer(clean, experienceMode, activeContextLabel);
    setReply(res);
    setQuery('');
  };

  const handlePushToTalk = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setReply({
        answer: 'Bu tarayıcıda ses tanıma desteklenmiyor; yukarıdaki metin kutusundan yazarak sorabilirsin.',
        source: 'Metin Alternatifi',
      });
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'tr-TR';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (ev) => {
        setListening(false);
        const spoken = ev.results?.[0]?.[0]?.transcript || '';
        if (spoken) {
          const res = computeTutorAnswer(spoken, experienceMode, activeContextLabel);
          setReply(res);
          speak(res.answer);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setReply({
          answer: 'Mikrofon izni alınamadı; metin kutusu üzerinden devam edebilirsin.',
          source: 'Mikrofon Durumu',
        });
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const posClass =
    placement === 'left'
      ? 'fixed bottom-16 md:bottom-5 left-4 z-40'
      : 'fixed bottom-16 md:bottom-5 right-4 z-40';

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Dijital Usta'yı aç"
        className={`${posClass} inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#222321] text-[#F4F0E8] border border-[#D69A4A]/50 shadow-lg hover:bg-[#30312E] text-xs font-semibold cursor-pointer`}
      >
        <MessageSquare className="w-4 h-4 text-[#D69A4A]" />
        <span>Dijital Usta</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Dijital Usta"
      className={`${posClass} w-[min(360px,92vw)] bg-[#1B1E1B] text-[#F4F0E8] border border-[#D69A4A]/45 rounded-xl shadow-2xl p-4 space-y-3`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#D69A4A]" />
          <strong className="text-sm text-[#F5D48C]">Dijital Usta</strong>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Dijital Usta'yı kapat"
          className="p-1 rounded hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-[#121512] border border-white/10 rounded-lg p-3 text-xs leading-relaxed space-y-1.5">
        <p>{reply.answer}</p>
        <div className="text-[11px] font-mono text-[#D69A4A]">Kaynak: {reply.source}</div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk(query);
        }}
        className="flex gap-1.5"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Örn: Yanlış kestim ne yapabilirim?"
          className="flex-1 px-2.5 py-2 rounded-md bg-[#262B26] border border-white/15 text-xs text-white placeholder:text-white/45"
        />
        <button
          type="submit"
          aria-label="Sor"
          className="px-3 py-2 rounded-md bg-[#52634F] text-white hover:bg-[#435240] cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handlePushToTalk}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#D69A4A] text-[#1D1B17] text-xs font-semibold cursor-pointer"
        >
          {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          <span>{listening ? 'Dinliyor…' : 'Bas-Konuş'}</span>
        </button>
        <button
          type="button"
          onClick={() => speak(reply.answer)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-[#E4DFD3] hover:bg-white/10 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Sesli Oku</span>
        </button>
      </div>
    </section>
  );
}
