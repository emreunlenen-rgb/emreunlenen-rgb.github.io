import {useEffect, useRef, useState} from 'react';
import {KeyRound, Loader2, MessageSquare, Mic, MicOff, Send, Sparkles, Volume2, X} from 'lucide-react';
import type {ExperienceMode} from '../engine/experienceStore';
import {
  askGeminiMasterCarpenter,
  getGeminiApiKey,
  saveGeminiApiKey,
  type TutorMessage,
} from '../engine/geminiAi';

interface DigitalTutorWidgetProps {
  experienceMode: ExperienceMode;
  activeContextLabel: string;
  placement?: 'left' | 'right';
}

const QUICK_PROMPTS = [
  '3 mm kerf nasıl hesaplanır?',
  'Ø8 kavela deliği kaç mm açılır?',
  'Yanlış kestim, nasıl kurtarırım?',
];

export function DigitalTutorWidget({
  experienceMode,
  activeContextLabel,
  placement = 'right',
}: DigitalTutorWidgetProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getGeminiApiKey());
  const [hasKey, setHasKey] = useState(() => Boolean(getGeminiApiKey()));
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      role: 'model',
      text: 'Merhaba! Ben TALAŞ Dijital Usta. Kesim payı, kavela birleşimi, doğru makine seçimi veya ahşap hataları hakkında her şeyi sorabilirsin.',
      source: getGeminiApiKey() ? 'Gemini 2.5 Flash · Hazır' : 'TALAŞ Dijital Usta',
    },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const speak = (text: string) => {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'tr-TR';
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore
    }
  };

  const handleAsk = async (rawQ: string) => {
    const clean = rawQ.trim();
    if (!clean || busy) return;
    setQuery('');
    const nextHistory: TutorMessage[] = [...messages, {role: 'user', text: clean}];
    setMessages(nextHistory);
    setBusy(true);
    const res = await askGeminiMasterCarpenter({
      question: clean,
      history: nextHistory,
      experienceMode,
      activeContextLabel,
    });
    setMessages((prev) => [...prev, {role: 'model', text: res.answer, source: res.source}]);
    setBusy(false);
  };

  const handlePushToTalk = () => {
    type SpeechRecLike = {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((ev: {results?: ArrayLike<ArrayLike<{transcript?: string}>>}) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: 'Bu tarayıcıda sesli tanıma desteklenmiyor. Sorunu yazarak doğrudan gönderebilirsin.',
          source: 'Tarayıcı Uyarısı',
        },
      ]);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'tr-TR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        setListening(false);
        if (transcript) void handleAsk(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeminiApiKey(apiKeyDraft);
    const active = Boolean(apiKeyDraft.trim());
    setHasKey(active);
    setShowKeyBox(false);
    setMessages((prev) => [
      ...prev,
      {
        role: 'model',
        text: active
          ? 'Gemini 2.5 Flash API bağlantısı aktif! Artık tüm marangozluk ve tasarım sorularına gerçek yapay zekâ ile derinlemesine yanıt verebilirim.'
          : 'API anahtarı temizlendi; yerel rehber moduna geçildi.',
        source: active ? 'Gemini 2.5 Flash Aktif' : 'Yerel Mod',
      },
    ]);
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
        className={`${posClass} inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1C2A24] text-white border border-[#E5B869]/60 shadow-lg hover:bg-[#263830] text-xs font-semibold cursor-pointer`}
      >
        <Sparkles className="w-4 h-4 text-[#E5B869]" />
        <span>Dijital Usta {hasKey ? '· Gemini' : ''}</span>
      </button>
    );
  }

  const lastModelMsg = [...messages].reverse().find((m) => m.role === 'model');

  return (
    <section
      aria-label="Dijital Usta"
      className={`${posClass} w-[min(400px,94vw)] bg-[#17211C] text-[#F4F0E8] border border-[#E5B869]/45 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[78vh]`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#121A16] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-[#E5B869] shrink-0" />
          <strong className="text-sm text-[#F5D48C] truncate">Dijital Usta</strong>
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              hasKey ? 'bg-[#2E7D5B]/30 text-[#8CF2BE]' : 'bg-white/10 text-[#C8D1CC]'
            }`}
          >
            {hasKey ? 'Gemini 2.5' : 'API Bekliyor'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            title="Gemini API Anahtarı Ayarla"
            aria-label="Gemini API Anahtarı Ayarla"
            className={`p-1.5 rounded-md cursor-pointer ${
              showKeyBox ? 'bg-[#E5B869] text-[#121A16]' : 'hover:bg-white/10 text-[#E5B869]'
            }`}
          >
            <KeyRound className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Dijital Usta'yı kapat"
            className="p-1.5 rounded-md hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Optional Gemini API Key Drawer */}
      {showKeyBox && (
        <form onSubmit={handleSaveKey} className="p-3 bg-[#1E2B24] border-b border-white/10 space-y-2">
          <div className="text-[11px] text-[#D3DDD7]">
            Ücretsiz <strong>Google AI Studio (Gemini)</strong> anahtarını gir; yalnızca senin tarayıcında saklanır ve hem Dijital Usta hem de <strong>Fotoğraftan Tasarla</strong> için kullanılır.
          </div>
          <div className="flex gap-1.5">
            <input
              type="password"
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="flex-1 px-2.5 py-1.5 rounded-md bg-[#121A16] border border-white/15 text-xs text-white font-mono"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-md bg-[#E5B869] text-[#121A16] text-xs font-bold cursor-pointer"
            >
              Kaydet
            </button>
          </div>
        </form>
      )}

      {/* Multi-turn Chat History */}
      <div ref={listRef} className="p-3.5 space-y-2.5 overflow-y-auto flex-1 min-h-[200px] max-h-[340px]">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
              m.role === 'user'
                ? 'bg-[#2B4036] text-white ml-8'
                : 'bg-[#111714] border border-white/10 text-[#EFECE6] mr-4'
            }`}
          >
            <p>{m.text}</p>
            {m.source && (
              <div className="mt-1.5 text-[10px] font-mono text-[#E5B869]">{m.source}</div>
            )}
          </div>
        ))}
        {busy && (
          <div className="inline-flex items-center gap-2 text-xs text-[#D3DDD7] px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E5B869]" />
            <span>Usta düşünüyor…</span>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-3.5 pb-2 flex gap-1.5 overflow-x-auto">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => void handleAsk(qp)}
            className="px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/15 text-[11px] text-[#E4DFD3] whitespace-nowrap cursor-pointer shrink-0"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Input & Voice Controls */}
      <div className="p-3 border-t border-white/10 bg-[#121A16] space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk(query);
          }}
          className="flex gap-1.5"
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Marangozluk sorusu sor…"
            className="flex-1 px-3 py-2 rounded-lg bg-[#1F2A24] border border-white/15 text-xs text-white placeholder:text-white/45"
          />
          <button
            type="submit"
            disabled={busy}
            aria-label="Sor"
            className="px-3 py-2 rounded-lg bg-[#2E7D5B] text-white hover:bg-[#25694B] cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePushToTalk}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5B869] text-[#121A16] text-xs font-bold cursor-pointer"
            >
              {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{listening ? 'Dinliyor…' : 'Bas-Konuş'}</span>
            </button>
            <button
              type="button"
              onClick={() => lastModelMsg && speak(lastModelMsg.text)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-[#E4DFD3] hover:bg-white/10 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Sesli Oku</span>
            </button>
          </div>
          {!hasKey && (
            <button
              type="button"
              onClick={() => setShowKeyBox(true)}
              className="text-[11px] font-semibold text-[#E5B869] underline underline-offset-2 cursor-pointer"
            >
              Gemini API Bağla
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
