import {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  Box,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FolderHeart,
  KeyRound,
  Loader2,
  Save,
  Send,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  CUSTOM_DESIGNS_UPDATED_EVENT,
  deleteCustomDesign,
  loadCustomDesigns,
  saveCustomDesign,
  updateDesignPublishStatus,
  type SavedCustomDesign,
} from '../data/customDesignsStore';
import {
  USER_EQUIPMENT_UPDATED_EVENT,
  getUserEquipmentNames,
} from '../data/userEquipment';
import {WOOD_SPECIES, calculateLumberCost, type LumberPartInput, type WoodSpeciesId} from '../data/furnitureCatalog';
import {recordCustomDesignTp} from '../engine/ustalikStore';
import type {ExperienceMode} from '../engine/experienceStore';
import {
  designFurnitureFromRoomPhoto,
  getGeminiApiKey,
  saveGeminiApiKey,
  type GeneratedRoomFurniturePlan,
  type RoomDesignMode,
} from '../engine/geminiAi';

interface AiRoomDesignerViewProps {
  experienceMode: ExperienceMode;
  onSendCustomPartsToWorkbench: (parts: LumberPartInput[], woodId: WoodSpeciesId) => void;
  onOpenIn3DWorkshop?: (designId: string) => void;
  onOpenEquipment?: () => void;
}

const FURNITURE_TYPES = [
  'Kitaplık',
  'Çalışma Masası',
  'TV Ünitesi',
  'Kanepe / Koltuk',
  'Sehpa',
  'Duvar Rafı',
  'Portmanto',
  'Komodin',
];

export function AiRoomDesignerView({
  experienceMode,
  onSendCustomPartsToWorkbench,
  onOpenIn3DWorkshop,
  onOpenEquipment,
}: AiRoomDesignerViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoThumb, setPhotoThumb] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg');

  const [activeSubTab, setActiveSubTab] = useState<'redesign' | 'space' | 'saved'>('redesign');
  const [designMode, setDesignMode] = useState<RoomDesignMode>('redesign');
  const [ownedTools, setOwnedTools] = useState<string[]>(() => getUserEquipmentNames());
  const [savedDesigns, setSavedDesigns] = useState<SavedCustomDesign[]>(() => loadCustomDesigns());
  const [activeDesignId, setActiveDesignId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [furnitureType, setFurnitureType] = useState<string>('Kitaplık');
  const [widthMm, setWidthMm] = useState<number>(1200);
  const [depthMm, setDepthMm] = useState<number>(340);
  const [heightMm, setHeightMm] = useState<number>(1800);
  const [woodId, setWoodId] = useState<WoodSpeciesId>('oak');
  const [note, setNote] = useState<string>('');
  const [copiedList, setCopiedList] = useState(false);

  useEffect(() => {
    const syncTools = () => setOwnedTools(getUserEquipmentNames());
    const syncDesigns = () => setSavedDesigns(loadCustomDesigns());
    window.addEventListener(USER_EQUIPMENT_UPDATED_EVENT, syncTools);
    window.addEventListener(CUSTOM_DESIGNS_UPDATED_EVENT, syncDesigns);
    return () => {
      window.removeEventListener(USER_EQUIPMENT_UPDATED_EVENT, syncTools);
      window.removeEventListener(CUSTOM_DESIGNS_UPDATED_EVENT, syncDesigns);
    };
  }, []);

  const [apiKeyDraft, setApiKeyDraft] = useState<string>(() => getGeminiApiKey());
  const [hasKey, setHasKey] = useState<boolean>(() => Boolean(getGeminiApiKey()));
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<GeneratedRoomFurniturePlan | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPhotoPreview(dataUrl);
      // Büyük telefon fotoğraflarını Gemini Vision için 1400px'e optimize et (asla kırpma yapmadan!)
      const img = new Image();
      img.onload = () => {
        const maxSide = 1400;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxSide || h > maxSide) {
          const sc = maxSide / Math.max(w, h);
          w = Math.round(w * sc);
          h = Math.round(h * sc);
        }
        try {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const resized = c.toDataURL('image/jpeg', 0.86);
            setPhotoMime('image/jpeg');
            setPhotoBase64(resized.slice(resized.indexOf(',') + 1));
            // Hafif 320px önizleme küçük resmi (Kendi Tasarımlarım kaydı için)
            const tw = Math.min(320, w);
            const th = Math.max(1, Math.round((h * tw) / Math.max(1, w)));
            const tc = document.createElement('canvas');
            tc.width = tw;
            tc.height = th;
            const tctx = tc.getContext('2d');
            if (tctx) {
              tctx.drawImage(img, 0, 0, tw, th);
              setPhotoThumb(tc.toDataURL('image/jpeg', 0.72));
            }
            return;
          }
        } catch {
          // fallback raw
        }
        setPhotoMime(file.type || 'image/jpeg');
        const comma = dataUrl.indexOf(',');
        setPhotoBase64(comma >= 0 ? dataUrl.slice(comma + 1) : null);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await designFurnitureFromRoomPhoto({
      designMode,
      imageBase64: photoBase64,
      imageMime: photoMime,
      furnitureType,
      widthMm,
      depthMm,
      heightMm,
      woodId,
      experienceMode,
      note,
    });
    setPlan(result);
    setActiveDesignId(null);
    setSaveToast(null);
    setBusy(false);
  };

  const ensureCurrentPlanSaved = (): SavedCustomDesign | null => {
    if (!plan) return null;
    const saved = saveCustomDesign({
      id: activeDesignId ?? undefined,
      furnitureType,
      designMode,
      thumbnailDataUrl: photoThumb,
      plan,
    });
    setActiveDesignId(saved.id);
    setSavedDesigns(loadCustomDesigns());
    recordCustomDesignTp(saved.id, saved.plan.title, 'saved');
    return saved;
  };

  const handleSaveCurrentPlan = () => {
    const saved = ensureCurrentPlanSaved();
    if (saved) {
      setSaveToast('Kendi Tasarımlarım listene kaydedildi (+30 TP).');
    }
  };

  const handleOpenCurrentIn3D = () => {
    const saved = ensureCurrentPlanSaved();
    if (saved && onOpenIn3DWorkshop) {
      onOpenIn3DWorkshop(saved.id);
    }
  };

  const handleSubmitForReview = (designId: string, title: string) => {
    updateDesignPublishStatus(designId, 'incelemede');
    recordCustomDesignTp(designId, title, 'review');
    setSavedDesigns(loadCustomDesigns());
    setSaveToast('Tasarımın editör onayına gönderildi (+25 TP). Onay sonrası topluluk kütüphanesinde yayınlanır.');
  };

  const handleDemoEditorApprove = (designId: string, title: string) => {
    updateDesignPublishStatus(designId, 'yayinda');
    recordCustomDesignTp(designId, title, 'published');
    setSavedDesigns(loadCustomDesigns());
    setSaveToast('Editör onayladı — tasarım topluluk kütüphanesinde yayında (+60 TP).');
  };

  const buildPlainShoppingText = (p: GeneratedRoomFurniturePlan) => {
    const lines = [
      `TALAŞ — MALZEME VE ALIŞVERİŞ LİSTESİ`,
      `Proje: ${p.title}`,
      `Ölçüler: ${p.dims.w} × ${p.dims.d} × ${p.dims.h} mm`,
      ``,
      `--- MALZEME VE HIRDAVAT SEPETİ ---`,
      ...p.shoppingList.map(
        (it) =>
          `[${it.category}] ${it.item} — ${it.qty}${it.estPriceTl ? ` (~${it.estPriceTl.toLocaleString('tr-TR')} TL)` : ''}`
      ),
      ``,
      `--- NET KESİM LİSTESİ (3 mm kerf) ---`,
      ...p.parts.map((pt) => `${pt.kod} · ${pt.ad}: ${pt.adet} adet · ${pt.boy}×${pt.en}×${pt.kalinlik} mm`),
    ];
    return lines.join('\n');
  };

  const handleCopyShoppingList = async () => {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(buildPlainShoppingText(plan));
      setCopiedList(true);
      window.setTimeout(() => setCopiedList(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadShoppingList = () => {
    if (!plan) return;
    const blob = new Blob([buildPlainShoppingText(plan)], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `talas-malzeme-listesi-${plan.dims.w}x${plan.dims.d}x${plan.dims.h}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const estCost = plan
    ? calculateLumberCost(plan.parts, {
        woodId: plan.woodId,
        pricePerM3: WOOD_SPECIES[plan.woodId].defaultPricePerM3,
        wastePct: 15,
        finishPerM2: 180,
        hardwareItems: plan.hardware.length,
      })
    : null;

  return (
    <div className="w-full">
      {/* Full-width Architectural Banner */}
      <section className="w-full bg-[#1C2A24] text-white border-b border-[#222321]/10">
        <div
          className="h-2.5 w-full opacity-55"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #D69A4A 0px, #D69A4A 1px, transparent 1px, transparent 12px)',
          }}
        />
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#E5B869]">
              <Camera className="w-4 h-4" />
              <span>Gemini Vision · Boşluktan Özel Mobilya</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-white">
              Fotoğraftan mobilyanı yeniden tasarla veya boşluğa özel üret.
            </h1>
            <p className="text-base text-[#D3DDD7]">
              Beğendiğin bir mobilyanın fotoğrafını yükleyip kendi ölçülerine uyarla ya da evindeki boşluğun fotoğrafını çek; kesim listesi ve montaj planın anında hazırlansın.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowKeyInput((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer shrink-0 ${
              hasKey
                ? 'bg-[#2E7D5B]/25 border-[#8CF2BE]/40 text-[#8CF2BE]'
                : 'bg-white/10 border-white/20 text-[#F3D89E] hover:bg-white/15'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>{hasKey ? '✓ Gemini Vision Aktif' : 'Gemini API Anahtarı Bağla'}</span>
          </button>
        </div>
      </section>

      <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-8 space-y-6">
        {showKeyInput && (
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#D69A4A]/50 p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="text-sm text-[#353733] flex-1">
              <strong>Google Gemini API Anahtarı:</strong> Yalnızca kendi tarayıcında saklanır, fotoğrafını doğrudan Gemini Vision ile analiz eder.
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="AIzaSy..."
                className="px-3 py-2 rounded-lg bg-white border border-[#222321]/20 text-sm font-mono w-64"
              />
              <button
                type="button"
                onClick={() => {
                  saveGeminiApiKey(apiKeyDraft);
                  setHasKey(Boolean(apiKeyDraft.trim()));
                  setShowKeyInput(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#1C2A24] text-white text-sm font-semibold cursor-pointer"
              >
                Kaydet
              </button>
            </div>
          </div>
        )}

        {/* Top 3-Tab Switcher: Mobilyayı Yeniden Ölçekle · Boşluğa Özel Tasarla · Kendi Tasarımlarım */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#222321]/10 pb-4">
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('redesign');
              setDesignMode('redesign');
            }}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
              activeSubTab === 'redesign'
                ? 'bg-[#1C2A24] text-white border-[#1C2A24] shadow-xs'
                : 'bg-[#F8F7F4] text-[#1E201D] border-[#222321]/12 hover:border-[#D69A4A]'
            }`}
          >
            🪑 Mobilyayı Yeniden Ölçekle
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('space');
              setDesignMode('space');
            }}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
              activeSubTab === 'space'
                ? 'bg-[#1C2A24] text-white border-[#1C2A24] shadow-xs'
                : 'bg-[#F8F7F4] text-[#1E201D] border-[#222321]/12 hover:border-[#D69A4A]'
            }`}
          >
            📐 Boşluğa Özel Tasarla
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('saved')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
              activeSubTab === 'saved'
                ? 'bg-[#1C2A24] text-white border-[#1C2A24] shadow-xs'
                : 'bg-[#F8F7F4] text-[#1E201D] border-[#222321]/12 hover:border-[#D69A4A]'
            }`}
          >
            <FolderHeart className="w-4 h-4 text-[#D69A4A]" />
            <span>Kendi Tasarımlarım</span>
            <span
              className={`font-mono text-xs px-2 py-0.5 rounded-full ${
                activeSubTab === 'saved' ? 'bg-white/15 text-[#F3D89E]' : 'bg-[#1C2A24] text-white'
              }`}
            >
              {savedDesigns.length}
            </span>
          </button>
        </div>

        {saveToast && (
          <div className="rounded-xl bg-[#EEF6F1] border border-[#2E7D5B]/30 px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#1C2A24]">
            <span className="font-medium">✓ {saveToast}</span>
            <button
              type="button"
              onClick={() => setSaveToast(null)}
              className="text-xs font-bold text-[#2E7D5B] cursor-pointer"
            >
              Kapat
            </button>
          </div>
        )}

        {activeSubTab === 'saved' ? (
          <section className="space-y-5">
            {savedDesigns.length === 0 ? (
              <div className="rounded-2xl bg-[#F8F7F4] border border-[#222321]/10 p-12 text-center space-y-3">
                <FolderHeart className="w-10 h-10 text-[#D69A4A] mx-auto" />
                <h2 className="font-editorial text-2xl font-bold text-[#1E201D]">
                  Henüz kayıtlı tasarımın yok
                </h2>
                <p className="text-sm text-[#555752] max-w-md mx-auto">
                  Fotoğraftan ürettiğin mobilya planlarını kaydettiğinde burada saklanır; istediğin zaman 3B atölyede açabilir, yeniden üretim yapmadan tüm çizimlere dönebilir ve editör onayıyla toplulukta yayınlayıp puan kazanabilirsin.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('redesign')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C2A24] text-white text-sm font-bold cursor-pointer"
                >
                  <span>İlk Tasarımını Oluştur</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {savedDesigns.map((d) => {
                  const statusLabel =
                    d.publishStatus === 'yayinda'
                      ? '✓ Toplulukta Yayında (+60 TP)'
                      : d.publishStatus === 'incelemede'
                        ? 'Editör Onayı Bekliyor (+25 TP)'
                        : 'Kişisel Tasarım';
                  const statusClass =
                    d.publishStatus === 'yayinda'
                      ? 'bg-[#2E7D5B] text-white'
                      : d.publishStatus === 'incelemede'
                        ? 'bg-[#E5B869] text-[#141D18]'
                        : 'bg-[#F4F0E8] text-[#79543B]';
                  return (
                    <article
                      key={d.id}
                      className="rounded-2xl bg-white border border-[#222321]/12 overflow-hidden flex flex-col justify-between shadow-xs"
                    >
                      <div>
                        <div className="h-44 bg-[#F8F7F4] relative flex items-center justify-center overflow-hidden border-b border-[#222321]/8">
                          {d.thumbnailDataUrl ? (
                            <img
                              src={d.thumbnailDataUrl}
                              alt={d.plan.title}
                              className="w-full h-full object-contain p-2"
                            />
                          ) : (
                            <Box className="w-10 h-10 text-[#C5BFA8]" />
                          )}
                          <span className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </div>
                        <div className="p-5 space-y-2">
                          <div className="text-xs font-mono text-[#79543B]">
                            {d.furnitureType} · {d.plan.dims.w} × {d.plan.dims.d} × {d.plan.dims.h} mm
                          </div>
                          <h3 className="font-editorial text-xl font-bold text-[#1E201D] leading-snug">
                            {d.plan.title}
                          </h3>
                          <p className="text-xs text-[#555752] line-clamp-2">{d.plan.summary}</p>
                          <div className="text-xs text-[#6B6E68]">
                            {d.plan.parts.reduce((s, p) => s + p.adet, 0)} parça ·{' '}
                            {new Date(d.createdAt).toLocaleDateString('tr-TR')}
                          </div>
                        </div>
                      </div>

                      <div className="p-4 pt-0 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenIn3DWorkshop?.(d.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1C2A24] text-white text-xs font-bold hover:bg-[#263830] cursor-pointer"
                          >
                            <Box className="w-3.5 h-3.5 text-[#E5B869]" />
                            <span>3B Atölyede Aç</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPlan(d.plan);
                              setActiveDesignId(d.id);
                              setFurnitureType(d.furnitureType);
                              setWidthMm(d.plan.dims.w);
                              setDepthMm(d.plan.dims.d);
                              setHeightMm(d.plan.dims.h);
                              setWoodId(d.plan.woodId);
                              setPhotoPreview(d.thumbnailDataUrl);
                              setPhotoThumb(d.thumbnailDataUrl);
                              setDesignMode(d.designMode);
                              setActiveSubTab(d.designMode);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#222321]/18 bg-white text-xs font-semibold text-[#1E201D] hover:border-[#D69A4A] cursor-pointer"
                          >
                            <span>Planı Geri Aç</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {d.publishStatus === 'taslak' && (
                            <button
                              type="button"
                              onClick={() => handleSubmitForReview(d.id, d.plan.title)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#79543B] hover:text-[#1C2A24] cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Editör Onayına Gönder (+25 TP)</span>
                            </button>
                          )}
                          {d.publishStatus === 'incelemede' && (
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-semibold text-[#79543B]">
                                Editör incelemesinde
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDemoEditorApprove(d.id, d.plan.title)}
                                className="text-left text-[11px] font-semibold text-[#2E7D5B] hover:underline cursor-pointer"
                              >
                                Demo: Editör onayı simüle et (+60 TP)
                              </button>
                            </div>
                          )}
                          {d.publishStatus === 'yayinda' && (
                            <span className="text-xs font-semibold text-[#2E7D5B]">
                              ✓ Ustanın Defteri'nde yayında
                            </span>
                          )}
                          {confirmDeleteId === d.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteCustomDesign(d.id);
                                  setSavedDesigns(loadCustomDesigns());
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded bg-[#C8232C] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Sil
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded border border-[#222321]/20 text-[11px] font-semibold text-[#353733] cursor-pointer"
                              >
                                İptal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(d.id)}
                              aria-label="Tasarımı sil"
                              className="p-1.5 rounded-md text-[#595B55] hover:text-[#C8232C] hover:bg-[#FDF2F0] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Photo Upload + 3 Quick Guided Questions */}
          <form
            onSubmit={handleGenerate}
            className="lg:col-span-5 rounded-2xl bg-[#F8F7F4] border border-[#222321]/10 p-6 space-y-5"
          >
            {/* 1. Photo Capture (100% uncropped object-contain preview!) */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-[#1E201D]">
                {designMode === 'redesign'
                  ? '1. Beğendiğin Mobilyanın Fotoğrafını Yükle (opsiyonel)'
                  : '1. Boşluğun Fotoğrafını Çek veya Yükle (opsiyonel)'}
              </label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full rounded-xl border-2 border-dashed border-[#222321]/20 bg-white hover:border-[#D69A4A] transition-colors p-3 flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden"
              >
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Yüklenen fotoğrafın tamamı"
                    className="w-full max-h-80 object-contain rounded-lg bg-[#F8F7F4]"
                  />
                ) : (
                  <div className="py-6 flex flex-col items-center gap-2">
                    <Upload className="w-7 h-7 text-[#79543B]" />
                    <span className="text-sm font-semibold text-[#1E201D]">
                      {designMode === 'redesign'
                        ? 'Mobilya Fotoğrafı Seç veya Kamerayla Çek'
                        : 'Telefon Kamerasıyla Çek veya Fotoğraf Seç'}
                    </span>
                    <span className="text-xs text-[#6B6E68]">
                      Fotoğraf kırpılmadan tam boyutuyla incelenir
                    </span>
                  </div>
                )}
              </button>
            </div>

            {/* 2. Exact Millimeter Space Dimensions */}
            <div className="space-y-2">
              <div className="text-sm font-bold text-[#1E201D]">
                {designMode === 'redesign' ? '2. İstediğin Yeni Ölçüler (mm)' : '2. Boşluk Ölçüleri (mm)'}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#555752]">Genişlik (mm)</span>
                  <input
                    type="number"
                    min={300}
                    max={4000}
                    step={10}
                    value={widthMm}
                    onChange={(e) => setWidthMm(Number(e.target.value) || 800)}
                    className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#222321]/18 text-sm font-mono font-semibold"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#555752]">Derinlik (mm)</span>
                  <input
                    type="number"
                    min={150}
                    max={1200}
                    step={10}
                    value={depthMm}
                    onChange={(e) => setDepthMm(Number(e.target.value) || 320)}
                    className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#222321]/18 text-sm font-mono font-semibold"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#555752]">Yükseklik (mm)</span>
                  <input
                    type="number"
                    min={300}
                    max={3000}
                    step={10}
                    value={heightMm}
                    onChange={(e) => setHeightMm(Number(e.target.value) || 1800)}
                    className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#222321]/18 text-sm font-mono font-semibold"
                  />
                </label>
              </div>
            </div>

            {/* 3. Furniture Type & Wood */}
            <div className="space-y-2">
              <div className="text-sm font-bold text-[#1E201D]">3. Ne Tasarlayalım?</div>
              <div className="flex flex-wrap gap-2">
                {FURNITURE_TYPES.map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => setFurnitureType(ft)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      furnitureType === ft
                        ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                        : 'bg-white text-[#353733] border-[#222321]/14 hover:border-[#D69A4A]'
                    }`}
                  >
                    {ft}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#555752]">Ahşap Türü</span>
                <select
                  value={woodId}
                  onChange={(e) => setWoodId(e.target.value as WoodSpeciesId)}
                  className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#222321]/18 text-sm font-medium"
                >
                  {(Object.keys(WOOD_SPECIES) as WoodSpeciesId[]).map((k) => (
                    <option key={k} value={k}>
                      {WOOD_SPECIES[k].name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#555752]">Özel Not (opsiyonel)</span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Örn: Alt raf kapaklı olsun"
                  className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#222321]/18 text-sm"
                />
              </label>
            </div>

            {/* Owned Equipment Context Strip */}
            <div className="rounded-xl bg-white border border-[#222321]/12 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0 text-[#353733]">
                <Wrench className="w-4 h-4 text-[#79543B] shrink-0" />
                <span className="truncate">
                  {ownedTools.length > 0
                    ? `Plan ${ownedTools.length} ekipmanına göre hazırlanacak`
                    : 'Ekipmanlarını seçerek planı aletlerine göre uyarla'}
                </span>
              </div>
              {onOpenEquipment && (
                <button
                  type="button"
                  onClick={onOpenEquipment}
                  className="font-semibold text-[#1C2A24] hover:text-[#79543B] underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  {ownedTools.length > 0 ? 'Düzenle' : 'Ekipman Seç'}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1C2A24] hover:bg-[#263830] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#E5B869]" />
                  <span>Gemini Tasarımı Hesaplıyor…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#E5B869]" />
                  <span>
                    {designMode === 'redesign'
                      ? 'Ölçeklenmiş Mobilya Planı Üret'
                      : 'Boşluğa Özel Mobilya Planı Üret'}
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Right: Generated Production Plan */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#222321]/12 p-6 sm:p-8 space-y-6">
            {!plan ? (
              <div className="py-16 text-center space-y-3">
                <Sparkles className="w-10 h-10 text-[#D69A4A] mx-auto" />
                <h2 className="font-editorial text-2xl font-bold text-[#1E201D]">
                  Özel tasarım planın burada oluşacak
                </h2>
                <p className="text-sm sm:text-base text-[#555752] max-w-md mx-auto">
                  Soldaki alandan fotoğrafını yükleyip ölçüleri gir; net kesim listesi, tahmini m³ maliyet ve adım adım montaj planı saniyeler içinde hazırlansın.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#222321]/10">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E7D5B]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {plan.usedGeminiVision
                          ? 'Gemini Vision ile Üretildi'
                          : 'Parametrik TALAŞ Motoru ile Üretildi'}
                      </span>
                    </span>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E201D]">
                      {plan.title}
                    </h2>
                    <p className="text-sm sm:text-base text-[#353733]">{plan.summary}</p>
                  </div>
                  {estCost && (
                    <div className="rounded-xl bg-[#F8F7F4] border border-[#222321]/10 px-4 py-3 text-right shrink-0">
                      <div className="text-xs text-[#555752]">Tahmini Malzeme</div>
                      <div className="font-mono text-xl font-bold text-[#1C2A24]">
                        {Math.round(estCost.totalCostTl).toLocaleString('tr-TR')} ₺
                      </div>
                      <div className="text-xs font-mono text-[#79543B]">
                        {estCost.grossM3.toFixed(3)} m³ · %15 fire
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Action Bar: 3B Workshop + Save + Community Review */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {onOpenIn3DWorkshop && (
                    <button
                      type="button"
                      onClick={handleOpenCurrentIn3D}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C2A24] hover:bg-[#263830] text-white text-xs sm:text-sm font-bold cursor-pointer shadow-xs"
                    >
                      <Box className="w-4 h-4 text-[#E5B869]" />
                      <span>3B Mobilya Atölyesinde Aç</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveCurrentPlan}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F4F0E8] hover:bg-[#EAE3D5] border border-[#D69A4A]/50 text-[#1C2A24] text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    {activeDesignId ? (
                      <>
                        <Check className="w-4 h-4 text-[#2E7D5B]" />
                        <span>Tasarımlarımda Kayıtlı</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 text-[#79543B]" />
                        <span>Tasarımlarıma Kaydet (+30 TP)</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const saved = ensureCurrentPlanSaved();
                      if (saved) handleSubmitForReview(saved.id, saved.plan.title);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#222321]/16 bg-white hover:border-[#D69A4A] text-[#353733] text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[#79543B]" />
                    <span>Editör Onayına Gönder (+25 TP)</span>
                  </button>
                </div>

                <div className="rounded-xl bg-[#F8F7F4] p-4 text-sm text-[#353733]">
                  <strong>Mekân ve Tolerans Notu:</strong> {plan.fitNotes}
                </div>

                {/* Cut List Table */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#1E201D]">
                      Net Kesim Listesi ({plan.parts.reduce((s, p) => s + p.adet, 0)} parça · 3 mm kerf)
                    </h3>
                    <button
                      type="button"
                      onClick={() => onSendCustomPartsToWorkbench(plan.parts, plan.woodId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C2A24] text-white text-xs font-semibold hover:bg-[#263830] cursor-pointer"
                    >
                      <span>2D Pafta ve Maliyete Aktar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-[#222321]/10">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F8F7F4] text-xs font-semibold text-[#555752]">
                        <tr>
                          <th className="px-3.5 py-2.5">Kod</th>
                          <th className="px-3.5 py-2.5">Parça</th>
                          <th className="px-3.5 py-2.5">Adet</th>
                          <th className="px-3.5 py-2.5">Ölçü (mm)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#222321]/8">
                        {plan.parts.map((p, i) => (
                          <tr key={i}>
                            <td className="px-3.5 py-2.5 font-mono font-bold text-[#79543B]">{p.kod}</td>
                            <td className="px-3.5 py-2.5 font-medium text-[#1E201D]">{p.ad}</td>
                            <td className="px-3.5 py-2.5 font-mono">{p.adet}×</td>
                            <td className="px-3.5 py-2.5 font-mono">
                              {p.boy} × {p.en} × {p.kalinlik}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Material & Hardware Shopping List */}
                <div className="space-y-3 rounded-2xl bg-[#FAF8F3] border border-[#222321]/12 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-[#79543B]" />
                      <h3 className="text-base font-bold text-[#1E201D]">
                        Hazır Malzeme ve Alışveriş Listesi
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyShoppingList()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#222321]/16 text-xs font-semibold text-[#1E201D] hover:border-[#D69A4A] cursor-pointer"
                      >
                        {copiedList ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#2E7D5B]" />
                            <span>Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <ClipboardCopy className="w-3.5 h-3.5" />
                            <span>Listeyi Kopyala</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadShoppingList}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C2A24] text-white text-xs font-semibold hover:bg-[#263830] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#E5B869]" />
                        <span>İndir (.txt)</span>
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#222321]/8 bg-white rounded-xl border border-[#222321]/10 overflow-hidden">
                    {plan.shoppingList.map((it, idx) => (
                      <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-[#F4F0E8] text-[#79543B]">
                              {it.category}
                            </span>
                            <span className="font-semibold text-[#1E201D]">{it.item}</span>
                          </div>
                          {it.note && <div className="text-xs text-[#6B6E68] mt-0.5">{it.note}</div>}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono font-semibold text-[#1C2A24]">{it.qty}</div>
                          {it.estPriceTl ? (
                            <div className="text-xs font-mono text-[#79543B]">
                              ~{it.estPriceTl.toLocaleString('tr-TR')} ₺
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Build Steps */}
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-[#1E201D]">Adım Adım Üretim Sırası</h3>
                  <ol className="space-y-2">
                    {plan.steps.map((s, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-[#353733]">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#1C2A24] text-white shrink-0 mt-0.5">
                          0{i + 1}
                        </span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FDF2F0] border border-[#C8232C]/20 text-sm text-[#6B1D17]">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#C8232C]" />
                  <div>
                    <strong>Güvenlik:</strong> {plan.safety}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
