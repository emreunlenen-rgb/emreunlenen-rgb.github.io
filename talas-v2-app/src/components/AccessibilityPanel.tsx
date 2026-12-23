import {useEffect, useState} from 'react';
import {Accessibility, Check, Eye, RotateCcw, Sparkles, X} from 'lucide-react';

export type FontScaleMode = 'normal' | 'large' | 'xlarge';
export type ColorVisionMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

export interface AccessibilitySettings {
  fontScale: FontScaleMode;
  highContrast: boolean;
  colorVision: ColorVisionMode;
  dyslexiaMode: boolean;
  readingGuide: boolean;
  reducedMotion: boolean;
  highlightLinks: boolean;
}

export const DEFAULT_A11Y_SETTINGS: AccessibilitySettings = {
  fontScale: 'normal',
  highContrast: false,
  colorVision: 'normal',
  dyslexiaMode: false,
  readingGuide: false,
  reducedMotion: false,
  highlightLinks: false,
};

const A11Y_STORAGE_KEY = 'talas.a11y.v1';

export function loadA11ySettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(A11Y_STORAGE_KEY);
    if (!raw) return DEFAULT_A11Y_SETTINGS;
    return {...DEFAULT_A11Y_SETTINGS, ...(JSON.parse(raw) as Partial<AccessibilitySettings>)};
  } catch {
    return DEFAULT_A11Y_SETTINGS;
  }
}

export function saveA11ySettings(settings: AccessibilitySettings): void {
  try {
    localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function applyA11ySettings(s: AccessibilitySettings): void {
  const root = document.documentElement;
  if (s.fontScale === 'normal') root.removeAttribute('data-font-scale');
  else root.setAttribute('data-font-scale', s.fontScale);

  root.classList.toggle('high-contrast', s.highContrast);
  root.classList.toggle('a11y-dyslexia', s.dyslexiaMode);
  root.classList.toggle('a11y-reduced-motion', s.reducedMotion);
  root.classList.toggle('a11y-highlight-links', s.highlightLinks);

  if (s.colorVision === 'normal') root.removeAttribute('data-color-vision');
  else root.setAttribute('data-color-vision', s.colorVision);
}

export function countActiveA11yFeatures(s: AccessibilitySettings): number {
  let n = 0;
  if (s.fontScale !== 'normal') n++;
  if (s.highContrast) n++;
  if (s.colorVision !== 'normal') n++;
  if (s.dyslexiaMode) n++;
  if (s.readingGuide) n++;
  if (s.reducedMotion) n++;
  if (s.highlightLinks) n++;
  return n;
}

const COLOR_VISION_OPTIONS: Array<{id: ColorVisionMode; label: string; desc: string}> = [
  {id: 'normal', label: 'Normal Görüş', desc: 'Standart renk paleti'},
  {id: 'protanopia', label: 'Protanopi', desc: 'Kırmızı renk zayıflığı uyarlaması'},
  {id: 'deuteranopia', label: 'Deuteranopi', desc: 'Yeşil renk zayıflığı uyarlaması'},
  {id: 'tritanopia', label: 'Tritanopi', desc: 'Mavi-sarı renk zayıflığı uyarlaması'},
  {id: 'achromatopsia', label: 'Monokrom', desc: 'Tam renk körlüğü için net gri tonlama'},
];

interface AccessibilityPanelProps {
  open: boolean;
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
  onClose: () => void;
}

export function AccessibilityRuntime({settings}: {settings: AccessibilitySettings}) {
  const [guideY, setGuideY] = useState<number>(280);

  useEffect(() => {
    applyA11ySettings(settings);
    saveA11ySettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!settings.readingGuide) return;
    const onMove = (e: MouseEvent) => setGuideY(e.clientY);
    window.addEventListener('mousemove', onMove, {passive: true});
    return () => window.removeEventListener('mousemove', onMove);
  }, [settings.readingGuide]);

  return (
    <>
      {/* Real SVG Color-Vision-Deficiency Daltonization Filters */}
      <svg
        aria-hidden="true"
        style={{position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none'}}
      >
        <defs>
          {/* Protanopia-friendly contrast shift (enhances red/green distinction via blue-amber channel) */}
          <filter id="a11y-protanopia">
            <feColorMatrix
              type="matrix"
              values="0.82 0.18 0.00 0 0
                      0.05 0.90 0.05 0 0
                      0.18 -0.10 0.92 0 0
                      0    0    0    1 0"
            />
          </filter>
          {/* Deuteranopia-friendly contrast shift */}
          <filter id="a11y-deuteranopia">
            <feColorMatrix
              type="matrix"
              values="0.90 0.10 0.00 0 0
                      0.00 0.80 0.20 0 0
                      -0.08 0.18 0.90 0 0
                      0    0    0    1 0"
            />
          </filter>
          {/* Tritanopia-friendly contrast shift */}
          <filter id="a11y-tritanopia">
            <feColorMatrix
              type="matrix"
              values="0.95 0.05 0.00 0 0
                      0.00 0.88 0.12 0 0
                      0.10 0.15 0.75 0 0
                      0    0    0    1 0"
            />
          </filter>
          {/* Achromatopsia (clean high-clarity luminance monochrome) */}
          <filter id="a11y-achromatopsia">
            <feColorMatrix
              type="matrix"
              values="0.299 0.587 0.114 0 0
                      0.299 0.587 0.114 0 0
                      0.299 0.587 0.114 0 0
                      0     0     0     1 0"
            />
          </filter>
        </defs>
      </svg>

      {/* Reading Guide Horizontal Ruler (for Dyslexia / ADHD / Visual Fatigue) */}
      {settings.readingGuide && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 pointer-events-none z-[60] transition-transform duration-75"
          style={{
            top: Math.max(0, guideY - 22),
            height: 44,
            backgroundColor: 'rgba(214, 154, 74, 0.14)',
            borderTop: '2px solid rgba(214, 154, 74, 0.85)',
            borderBottom: '2px solid rgba(214, 154, 74, 0.85)',
          }}
        />
      )}
    </>
  );
}

export function AccessibilityPanel({
  open,
  settings,
  onChange,
  onClose,
}: AccessibilityPanelProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const update = (patch: Partial<AccessibilitySettings>) => onChange({...settings, ...patch});
  const activeCount = countActiveA11yFeatures(settings);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141D18]/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-panel-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-[#222321]/16 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[#1E201D]"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#1C2A24] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-white/10 text-[#E5B869] inline-flex items-center justify-center shrink-0">
              <Accessibility className="w-5 h-5" />
            </span>
            <div>
              <h2 id="a11y-panel-title" className="font-editorial text-xl font-bold text-white leading-tight">
                Erişilebilirlik Merkezi
              </h2>
              <p className="text-xs text-[#D3DDD7]">
                Görüş, renk algısı, disleksi ve okuma rahatlığı için arayüzü kendine göre uyarla.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Erişilebilirlik panelini kapat"
            className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Quick Presets */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#79543B]">
              Tek Tıkla Hazır Profiller
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...DEFAULT_A11Y_SETTINGS,
                    highContrast: true,
                    highlightLinks: true,
                    fontScale: 'large',
                  })
                }
                className="text-left px-3.5 py-2.5 rounded-xl border border-[#222321]/14 bg-[#FAF8F3] hover:border-[#D69A4A] cursor-pointer"
              >
                <div className="text-xs font-bold text-[#1E201D]">👁️ Az Gören / Yüksek Kontrast</div>
                <div className="text-[11px] text-[#555752] mt-0.5">Keskin siyah-beyaz + büyük yazı</div>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...DEFAULT_A11Y_SETTINGS,
                    dyslexiaMode: true,
                    readingGuide: true,
                    fontScale: 'large',
                  })
                }
                className="text-left px-3.5 py-2.5 rounded-xl border border-[#222321]/14 bg-[#FAF8F3] hover:border-[#D69A4A] cursor-pointer"
              >
                <div className="text-xs font-bold text-[#1E201D]">📖 Disleksi Dostu Okuma</div>
                <div className="text-[11px] text-[#555752] mt-0.5">Geniş aralık + okuma kılavuzu</div>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...DEFAULT_A11Y_SETTINGS,
                    reducedMotion: true,
                    readingGuide: true,
                    highlightLinks: true,
                  })
                }
                className="text-left px-3.5 py-2.5 rounded-xl border border-[#222321]/14 bg-[#FAF8F3] hover:border-[#D69A4A] cursor-pointer"
              >
                <div className="text-xs font-bold text-[#1E201D]">🎯 Odak ve Dikkat Modu</div>
                <div className="text-[11px] text-[#555752] mt-0.5">Hareketsiz ekran + odak bandı</div>
              </button>
            </div>
          </div>

          {/* Typography Scale */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#79543B]">
              Yazı Boyutu
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'normal', label: 'Normal (A)'},
                  {id: 'large', label: 'Büyük (A+)'},
                  {id: 'xlarge', label: 'Çok Büyük (A++)'},
                ] as Array<{id: FontScaleMode; label: string}>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({fontScale: opt.id})}
                  aria-pressed={settings.fontScale === opt.id}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    settings.fontScale === opt.id
                      ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                      : 'bg-white text-[#1E201D] border-[#222321]/15 hover:border-[#D69A4A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Vision Deficiency */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#79543B]">
              <Eye className="w-3.5 h-3.5" />
              <span>Renk Körlüğü Desteği</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {COLOR_VISION_OPTIONS.map((opt) => {
                const active = settings.colorVision === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update({colorVision: opt.id})}
                    aria-pressed={active}
                    className={`text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                        : 'bg-white text-[#1E201D] border-[#222321]/15 hover:border-[#D69A4A]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div className={`text-[11px] ${active ? 'text-[#D3DDD7]' : 'text-[#555752]'}`}>
                        {opt.desc}
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#E5B869] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Individual Toggles */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#79543B]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Okuma, Kontrast ve Hareket Ayarları</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    key: 'highContrast',
                    title: 'Yüksek Kontrast Modu',
                    desc: 'Saf siyah-beyaz zemin ve keskin çerçeveler',
                  },
                  {
                    key: 'dyslexiaMode',
                    title: 'Disleksi Dostu Okuma',
                    desc: 'Geniş harf/kelime aralığı ve krem okuma zemini',
                  },
                  {
                    key: 'readingGuide',
                    title: 'Okuma Kılavuzu Cetveli',
                    desc: 'Satır takibi için fareyi izleyen yatay şerit',
                  },
                  {
                    key: 'reducedMotion',
                    title: 'Hareketi Azalt',
                    desc: 'Tüm geçiş ve animasyonları durdurur',
                  },
                  {
                    key: 'highlightLinks',
                    title: 'Bağlantı ve Odak Vurgusu',
                    desc: 'Tüm düğme ve bağlantıları belirginleştirir',
                  },
                ] as Array<{key: keyof AccessibilitySettings; title: string; desc: string}>
              ).map((item) => {
                const active = Boolean(settings[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => update({[item.key]: !active})}
                    aria-pressed={active}
                    className={`text-left px-3.5 py-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                        : 'bg-[#FAF8F3] text-[#1E201D] border-[#222321]/14 hover:border-[#D69A4A]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{item.title}</div>
                      <div className={`text-[11px] mt-0.5 ${active ? 'text-[#D3DDD7]' : 'text-[#555752]'}`}>
                        {item.desc}
                      </div>
                    </div>
                    <span
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                        active ? 'bg-[#E5B869] justify-end' : 'bg-[#D0CCC2] justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F8F7F4] border-t border-[#222321]/10 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={activeCount === 0}
            onClick={() => onChange(DEFAULT_A11Y_SETTINGS)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#79543B] hover:text-[#1C2A24] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Tümünü Sıfırla</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#1C2A24] hover:bg-[#263830] text-white text-xs font-bold cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}
