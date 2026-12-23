import {useCallback, useEffect, useRef, useState} from 'react';
import {patchTalasAgentContext} from '../engine/talasAgentContext';
import {KeyRound, Loader2, MessageSquare, Mic, MicOff, Send, Sparkles, Square, Volume2, Wrench, X} from 'lucide-react';
import {
  USER_EQUIPMENT_UPDATED_EVENT,
  getUserEquipmentNames,
} from '../data/userEquipment';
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
  onOpenEquipment?: () => void;
}

const QUICK_PROMPTS = [
  '3 mm kerf nasıl hesaplanır?',
  'Ø8 kavela deliği kaç mm açılır?',
  'Yanlış kestim, nasıl kurtarırım?',
];

function prepareTurkishSpeechSentences(raw: string): string[] {
  const cleaned = raw
    // Şapkalı harfleri Türkçe TTS motorlarının hatasız okuyacağı düz harflere çevir
    .replace(/â/g, 'a')
    .replace(/Â/g, 'A')
    .replace(/î/g, 'i')
    .replace(/Î/g, 'I')
    .replace(/û/g, 'u')
    .replace(/Û/g, 'U')
    // Markdown ve süs karakterlerini temizle
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/[*_`#]/g, '')
    // Teknik sembolleri anlaşılır Türkçe okunuşa çevir
    .replace(/[Øø]\s*(\d+)/g, '$1 milimetre çapında ')
    .replace(/(\d+)\s*[×xX]\s*(\d+)/g, '$1 çarpı $2')
    .replace(/(\d+)\s*mm\b/gi, '$1 milimetre')
    .replace(/(\d+)\s*cm\b/gi, '$1 santimetre')
    .replace(/(\d+)\s*°/g, '$1 derece')
    .replace(/→/g, ', sonra ')
    .replace(/[·—–|]/g, ', ')
    .replace(/\//g, ' veya ')
    // Satır sonlarını nokta ile ayır ki kelimeler birbirine ulanmasın
    .replace(/([a-zA-Z0-9ğüşöçıİĞÜŞÖÇ])\s*\n+\s*/g, '$1. ')
    .replace(/\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\.\s*\./g, '.')
    .trim();

  if (!cleaned) return [];
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeVoiceCommand(raw: string): string {
  return raw
    .trim()
    .replace(/^(hey\s+)?(dijital\s+)?usta[,!\s]+/i, '')
    .replace(/^(merhaba|selam)\s+usta[,!\s]+/i, '')
    .trim();
}

function pickBestTurkishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const trVoices = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('tr'));
  if (!trVoices.length) return null;
  return (
    trVoices.find((v) => /natural|online|emel|ahmet/i.test(v.name)) ||
    trVoices.find((v) => /google/i.test(v.name)) ||
    trVoices.find((v) => /yelda|cem/i.test(v.name)) ||
    trVoices[0]
  );
}

export function DigitalTutorWidget({
  experienceMode,
  activeContextLabel,
  placement = 'right',
  onOpenEquipment,
}: DigitalTutorWidgetProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [ownedTools, setOwnedTools] = useState<string[]>(() => getUserEquipmentNames());
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getGeminiApiKey());
  const [hasKey, setHasKey] = useState(() => Boolean(getGeminiApiKey()));
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      role: 'model',
      text: 'Hoş geldin, ben Dijital Usta. Mobilya atölyesinde hangi parçayı kestiğini bilirim; "Usta, dördüncü parçayı bitirdim, beşincinin ölçüsü neydi?" diye sorabilirsin. Sürekli dinleme için alttaki "Sürekli dinle" düğmesini aç.',
      source: getGeminiApiKey() ? 'Dijital Usta · Hazır' : 'TALAŞ Dijital Usta',
    },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const speechSessionRef = useRef(0);
  const handsFreeRef = useRef(false);
  const recognitionRef = useRef<{stop: () => void; start: () => void} | null>(null);
  const autoSpeakReplyRef = useRef(false);
  const busyRef = useRef(false);
  const handleAskRef = useRef<(q: string) => Promise<void>>(async () => {});

  const stopSpeaking = useCallback(() => {
    speechSessionRef.current += 1;
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    setSpeaking(false);
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, stopSpeaking]);

  useEffect(() => {
    patchTalasAgentContext({screenLabel: activeContextLabel});
  }, [activeContextLabel]);

  useEffect(() => {
    const syncTools = () => setOwnedTools(getUserEquipmentNames());
    window.addEventListener(USER_EQUIPMENT_UPDATED_EVENT, syncTools);
    return () => {
      window.removeEventListener(USER_EQUIPMENT_UPDATED_EVENT, syncTools);
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const stopRecognition = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setListening(false);
  }, []);

  type SpeechRecLike = {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    onresult: ((ev: {results: ArrayLike<{isFinal: boolean; 0: {transcript?: string}}>}) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
  };

  const startHandsFreeListening = useCallback(() => {
    stopSpeaking();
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
          text: 'Bu tarayıcı sürekli dinlemeyi desteklemiyor. Bas-Konuş veya yazılı soru kullan.',
          source: 'Tarayıcı Uyarısı',
        },
      ]);
      setHandsFree(false);
      handsFreeRef.current = false;
      return;
    }
    stopRecognition();
    const rec = new SR();
    recognitionRef.current = rec;
    rec.lang = 'tr-TR';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    setListening(true);

    rec.onresult = (ev) => {
      if (busyRef.current) return;
      for (let i = ev.results.length - 1; i >= 0; i--) {
        const row = ev.results[i];
        if (!row.isFinal) continue;
        const transcript = normalizeVoiceCommand(row[0]?.transcript ?? '');
        if (transcript.length < 5) continue;
        autoSpeakReplyRef.current = true;
        void handleAskRef.current(transcript);
        break;
      }
    };
    rec.onerror = () => {
      if (!handsFreeRef.current) setListening(false);
    };
    rec.onend = () => {
      if (handsFreeRef.current && open) {
        window.setTimeout(() => {
          try {
            rec.start();
            setListening(true);
          } catch {
            setListening(false);
          }
        }, 280);
      } else {
        setListening(false);
      }
    };
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }, [open, stopRecognition, stopSpeaking]);

  useEffect(() => {
    handsFreeRef.current = handsFree;
    if (!open) {
      stopRecognition();
      return;
    }
    if (handsFree) startHandsFreeListening();
    else stopRecognition();
    return () => stopRecognition();
  }, [handsFree, open, startHandsFreeListening, stopRecognition]);

  const speak = useCallback((text: string) => {
    try {
      if (!('speechSynthesis' in window)) return;
      stopSpeaking();
      const sentences = prepareTurkishSpeechSentences(text);
      if (!sentences.length) return;

      const sessionId = speechSessionRef.current;
      const voice = pickBestTurkishVoice();
      setSpeaking(true);

      const speakIndex = (idx: number) => {
        if (speechSessionRef.current !== sessionId) return;
        if (idx >= sentences.length) {
          setSpeaking(false);
          return;
        }
        const u = new SpeechSynthesisUtterance(sentences[idx]);
        u.lang = 'tr-TR';
        if (voice) u.voice = voice;
        u.rate = 0.93;
        u.pitch = 1.02;
        u.onend = () => {
          if (speechSessionRef.current !== sessionId) return;
          window.setTimeout(() => speakIndex(idx + 1), 140);
        };
        u.onerror = () => {
          if (speechSessionRef.current === sessionId) setSpeaking(false);
        };
        window.speechSynthesis.speak(u);
      };

      speakIndex(0);
    } catch {
      setSpeaking(false);
    }
  }, [stopSpeaking]);

  const handleAsk = useCallback(
    async (rawQ: string) => {
      const clean = rawQ.trim();
      if (!clean || busyRef.current) return;
      stopSpeaking();
      setQuery('');
      const nextHistory: TutorMessage[] = [...messages, {role: 'user', text: clean}];
      setMessages(nextHistory);
      setBusy(true);
      busyRef.current = true;
      const res = await askGeminiMasterCarpenter({
        question: clean,
        history: nextHistory,
        experienceMode,
        activeContextLabel,
      });
      setMessages((prev) => [...prev, {role: 'model', text: res.answer, source: res.source}]);
      setBusy(false);
      busyRef.current = false;
      if (autoSpeakReplyRef.current || handsFreeRef.current) {
        autoSpeakReplyRef.current = false;
        speak(res.answer);
      }
    },
    [activeContextLabel, experienceMode, messages, speak, stopSpeaking]
  );

  useEffect(() => {
    handleAskRef.current = handleAsk;
  }, [handleAsk]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  const handlePushToTalk = () => {
    stopSpeaking();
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
        if (transcript) {
          autoSpeakReplyRef.current = true;
          void handleAsk(transcript);
        }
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
          ? 'Gemini bağlantısı aktif. Kısa ve net yanıt vermeye hazırım.'
          : 'API anahtarı temizlendi; yerel moda geçildi.',
        source: active ? 'Gemini Flash Aktif' : 'Yerel Mod',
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
            {hasKey ? 'Gemini AI' : 'API Bekliyor'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {speaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              title="Sesli okumayı durdur"
              aria-label="Sesli okumayı durdur"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Durdur</span>
            </button>
          )}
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
            onClick={() => {
              stopSpeaking();
              setOpen(false);
            }}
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

      {/* User's Owned Equipment Context Bar */}
      <div className="px-3.5 py-2 bg-[#16201B] border-b border-white/10 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#D3DDD7] min-w-0">
          <Wrench className="w-3.5 h-3.5 text-[#E5B869] shrink-0" />
          <span className="truncate">
            {ownedTools.length > 0
              ? `Ekipmanlarım: ${ownedTools.length} alet aktif`
              : 'Ekipmanlarım seçilmedi'}
          </span>
        </div>
        {onOpenEquipment && (
          <button
            type="button"
            onClick={onOpenEquipment}
            className="text-[#E5B869] font-semibold hover:underline shrink-0 cursor-pointer"
          >
            {ownedTools.length > 0 ? 'Düzenle' : 'Seç'}
          </button>
        )}
      </div>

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
            ref={inputRef}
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

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setHandsFree((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                handsFree
                  ? 'bg-[#2E7D5B] text-white ring-2 ring-[#8CF2BE]/50'
                  : 'bg-white/10 text-[#E4DFD3] hover:bg-white/15'
              }`}
            >
              {handsFree ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>{handsFree ? 'Atölye dinliyor' : 'Sürekli dinle'}</span>
            </button>
            <button
              type="button"
              onClick={handlePushToTalk}
              disabled={handsFree}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5B869] text-[#121A16] text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              {listening && !handsFree ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{listening && !handsFree ? 'Dinliyor…' : 'Bas-Konuş'}</span>
            </button>
            {speaking ? (
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Durdur</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => lastModelMsg && speak(lastModelMsg.text)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-[#E4DFD3] hover:bg-white/10 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Sesli Oku</span>
              </button>
            )}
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
