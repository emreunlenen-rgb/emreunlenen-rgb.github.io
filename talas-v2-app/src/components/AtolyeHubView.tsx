import {useEffect, useMemo, useRef, useState} from 'react';
import {Box, Download, Plus, Trash2, Upload} from 'lucide-react';
import {
  CUSTOM_DESIGNS_UPDATED_EVENT,
  loadCustomDesigns,
  type SavedCustomDesign,
} from '../data/customDesignsStore';
import {
  FURNITURE_CATALOG,
  WOOD_SPECIES,
  calculateLumberCost,
  packSheetCutList,
  type LumberPartInput,
  type WoodSpeciesId,
} from '../data/furnitureCatalog';
import {
  USTALIK_RANKS,
  computeTotalUstalikTp,
  exportUstalikBackupJson,
  importUstalikBackupJson,
  recordWorkbenchMilestone,
  saveUstalikState,
  type UstalikState,
} from '../engine/ustalikStore';

interface AtolyeHubViewProps {
  ustalik: UstalikState;
  initialModelId?: string | null;
  initialTab?: 'maliyet' | 'pafta' | 'defter';
  customParts?: LumberPartInput[] | null;
  customWoodId?: WoodSpeciesId | null;
  onOpenIn3DWorkshop?: (designId: string) => void;
}

const SHEET_PRESETS = [
  {label: '2800 × 2100 mm (Standart MDF / Sunta)', w: 2800, h: 2100},
  {label: '2440 × 1220 mm (Huş Kontrplak)', w: 2440, h: 1220},
  {label: '2500 × 1250 mm (Masif Panel)', w: 2500, h: 1250},
];

const PART_COLORS = ['#D8BE98', '#C7A97C', '#B6956B', '#A9B2A2', '#D69A4A', '#9E7B5E'];

export function AtolyeHubView({
  ustalik,
  initialModelId,
  initialTab = 'maliyet',
  customParts = null,
  customWoodId = null,
  onOpenIn3DWorkshop,
}: AtolyeHubViewProps) {
  const [activeTab, setActiveTab] = useState<'maliyet' | 'pafta' | 'defter'>(initialTab);
  const [savedDesigns, setSavedDesigns] = useState<SavedCustomDesign[]>(() => loadCustomDesigns());

  useEffect(() => {
    const sync = () => setSavedDesigns(loadCustomDesigns());
    window.addEventListener(CUSTOM_DESIGNS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(CUSTOM_DESIGNS_UPDATED_EVENT, sync);
  }, []);
  const [selectedModelId, setSelectedModelId] = useState<string>(
    initialModelId || FURNITURE_CATALOG[0].id
  );

  const initialModel =
    FURNITURE_CATALOG.find((m) => m.id === (initialModelId || FURNITURE_CATALOG[0].id)) ??
    FURNITURE_CATALOG[0];

  const [parts, setParts] = useState<LumberPartInput[]>(() =>
    initialModel.parts.map((p) => ({
      kod: p.kod,
      ad: p.ad,
      adet: p.adet,
      boy: p.boy,
      en: p.en,
      kalinlik: p.kalinlik,
    }))
  );
  const [woodId, setWoodId] = useState<WoodSpeciesId>(initialModel.woodMat);
  const [pricePerM3, setPricePerM3] = useState<number>(WOOD_SPECIES[initialModel.woodMat].defaultPricePerM3);
  const [wastePct, setWastePct] = useState<number>(15);
  const [finishPerM2, setFinishPerM2] = useState<number>(180);
  const [hardwareItems, setHardwareItems] = useState<number>(initialModel.hardware.length);

  // Sheet nester settings
  const [sheetPresetIdx, setSheetPresetIdx] = useState<number>(0);
  const [kerfMm, setKerfMm] = useState<number>(3);
  const [hoveredPartInfo, setHoveredPartInfo] = useState<string | null>(null);

  // Profile fields
  const [displayName, setDisplayName] = useState(ustalik.displayName);
  const [workshopName, setWorkshopName] = useState(ustalik.workshopName);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!customParts || customParts.length === 0) return;
    setParts(customParts);
    if (customWoodId && WOOD_SPECIES[customWoodId]) {
      setWoodId(customWoodId);
      setPricePerM3(WOOD_SPECIES[customWoodId].defaultPricePerM3);
    }
  }, [customParts, customWoodId]);

  useEffect(() => {
    if (!initialModelId) return;
    const m = FURNITURE_CATALOG.find((x) => x.id === initialModelId);
    if (!m) return;
    setSelectedModelId(m.id);
    setParts(
      m.parts.map((p) => ({
        kod: p.kod,
        ad: p.ad,
        adet: p.adet,
        boy: p.boy,
        en: p.en,
        kalinlik: p.kalinlik,
      }))
    );
    setWoodId(m.woodMat);
    setPricePerM3(WOOD_SPECIES[m.woodMat].defaultPricePerM3);
    setHardwareItems(m.hardware.length);
  }, [initialModelId]);

  const loadFurniturePreset = (modelId: string) => {
    setSelectedModelId(modelId);
    const m = FURNITURE_CATALOG.find((x) => x.id === modelId);
    if (!m) return;
    setParts(
      m.parts.map((p) => ({
        kod: p.kod,
        ad: p.ad,
        adet: p.adet,
        boy: p.boy,
        en: p.en,
        kalinlik: p.kalinlik,
      }))
    );
    setWoodId(m.woodMat);
    setPricePerM3(WOOD_SPECIES[m.woodMat].defaultPricePerM3);
    setHardwareItems(m.hardware.length);
  };

  const cost = useMemo(
    () =>
      calculateLumberCost(parts, {
        woodId,
        pricePerM3,
        wastePct,
        finishPerM2,
        hardwareItems,
      }),
    [parts, woodId, pricePerM3, wastePct, finishPerM2, hardwareItems]
  );

  const sheetPreset = SHEET_PRESETS[sheetPresetIdx] ?? SHEET_PRESETS[0];
  const nesting = useMemo(
    () => packSheetCutList(parts, sheetPreset.w, sheetPreset.h, kerfMm),
    [parts, sheetPreset.w, sheetPreset.h, kerfMm]
  );

  const tpSummary = useMemo(() => computeTotalUstalikTp(ustalik), [ustalik]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveUstalikState({
      ...ustalik,
      displayName: displayName.trim(),
      workshopName: workshopName.trim(),
    });
    setBackupNotice('Ustalık profili kaydedildi.');
  };

  const handleExportBackup = () => {
    const blob = new Blob([exportUstalikBackupJson()], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `talas-ustalik-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Tüm ilerleme ve Ustalık Defteri JSON olarak indirildi.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const ok = importUstalikBackupJson(text);
    setBackupNotice(
      ok
        ? 'Yedek başarıyla geri yüklendi!'
        : 'Geçersiz yedek dosyası. Lütfen TALAŞ JSON yedeği seç.'
    );
  };

  return (
    <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-10 space-y-8">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#222321]/12">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-mono text-[#79543B]">
            ATÖLYE ÇALIŞMA MASASI · {activeTab === 'maliyet' ? 'm³ MALİYET' : activeTab === 'pafta' ? '2D LEVHA PAFTASI (3 mm KERF)' : 'USTANIN DEFTERİ'}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#222321] leading-tight">
            Üretimden önce her milimetreyi planla.
          </h1>
        </div>
      </section>

      {/* Preset Loader Bar (shared between Maliyet & Pafta) */}
      {activeTab !== 'defter' && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF8F3] border border-[#222321]/12 rounded-lg px-5 py-3.5">
          <div className="text-xs text-[#4E504B]">
            <strong className="text-[#222321]">Hazır Proje Yükle:</strong> Hazır mobilya modellerinden birinin
            kesim listesini tek tıkla aktarıp düzenleyebilirsin.
          </div>
          <select
            value={selectedModelId}
            onChange={(e) => loadFurniturePreset(e.target.value)}
            className="px-3 py-2 rounded-md bg-white border border-[#222321]/18 text-xs font-medium text-[#222321]"
          >
            {FURNITURE_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code} — {m.name}
              </option>
            ))}
          </select>
        </section>
      )}

      {/* TAB 1: KERESTE m³ & MALİYET MOTORU */}
      {activeTab === 'maliyet' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl text-[#222321]">Parça ve Kesim Ölçüleri (mm)</h2>
              <button
                type="button"
                onClick={() =>
                  setParts((prev) => [
                    ...prev,
                    {
                      kod: `P0${prev.length + 1}`,
                      ad: 'Yeni parça',
                      adet: 1,
                      boy: 600,
                      en: 300,
                      kalinlik: 18,
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Parça Ekle</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#222321]/14 text-[#595B55] font-mono">
                    <th className="py-2 pr-2">Parça Adı</th>
                    <th className="py-2 px-1.5 w-16">Adet</th>
                    <th className="py-2 px-1.5 w-20">Boy</th>
                    <th className="py-2 px-1.5 w-20">En</th>
                    <th className="py-2 px-1.5 w-20">Kal.</th>
                    <th className="py-2 pl-1.5 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222321]/8">
                  {parts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#595B55]">
                        Henüz parça yok. Üstten <strong>Parça Ekle</strong> butonuna basarak veya hazır proje seçerek başlayabilirsin.
                      </td>
                    </tr>
                  ) : (
                    parts.map((row, idx) => (
                    <tr key={`${row.kod}-${idx}`}>
                      <td className="py-2 pr-2">
                        <input
                          type="text"
                          value={row.ad}
                          onChange={(e) =>
                            setParts((prev) =>
                              prev.map((r, i) => (i === idx ? {...r, ad: e.target.value} : r))
                            )
                          }
                          className="w-full px-2 py-1.5 rounded bg-white border border-[#222321]/14 text-[#222321]"
                        />
                      </td>
                      {(['adet', 'boy', 'en', 'kalinlik'] as const).map((field) => (
                        <td key={field} className="py-2 px-1.5">
                          <input
                            type="number"
                            min={1}
                            value={row[field]}
                            onChange={(e) =>
                              setParts((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? {...r, [field]: Number(e.target.value) || 0} : r
                                )
                              )
                            }
                            className="w-full px-2 py-1.5 rounded bg-white border border-[#222321]/14 font-mono text-[#222321]"
                          />
                        </td>
                      ))}
                      <td className="py-2 pl-1.5">
                        <button
                          type="button"
                          onClick={() => setParts((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-[#595B55] hover:text-[#A8382B] cursor-pointer"
                          title="Satırı sil"
                          aria-label={`${row.ad} satırını sil`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-5 space-y-4">
              <h3 className="font-editorial text-lg text-[#222321]">Malzeme ve Birim Ayarları</h3>

              <label className="block space-y-1 text-xs">
                <span className="text-[#595B55]">Ağaç Türü</span>
                <select
                  value={woodId}
                  onChange={(e) => {
                    const id = e.target.value as WoodSpeciesId;
                    setWoodId(id);
                    setPricePerM3(WOOD_SPECIES[id].defaultPricePerM3);
                    recordWorkbenchMilestone('costUsed', 'Ağaç türü maliyet hesabı güncellendi');
                  }}
                  className="w-full px-3 py-2 rounded-md bg-white border border-[#222321]/18 text-xs text-[#222321]"
                >
                  {Object.values(WOOD_SPECIES).map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} ({sp.densityKgM3} kg/m³)
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="block space-y-1">
                  <span className="text-[#595B55]">Kereste (₺/m³)</span>
                  <input
                    type="number"
                    value={pricePerM3}
                    onChange={(e) => setPricePerM3(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-2 rounded-md bg-white border border-[#222321]/18 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#595B55]">Fire Payı (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={wastePct}
                    onChange={(e) => setWastePct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-2 rounded-md bg-white border border-[#222321]/18 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#595B55]">Cila / Yağ (₺/m²)</span>
                  <input
                    type="number"
                    value={finishPerM2}
                    onChange={(e) => setFinishPerM2(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-2 rounded-md bg-white border border-[#222321]/18 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#595B55]">Donanım Kalemi</span>
                  <input
                    type="number"
                    min={0}
                    value={hardwareItems}
                    onChange={(e) => setHardwareItems(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-2 rounded-md bg-white border border-[#222321]/18 font-mono"
                  />
                </label>
              </div>
            </div>

            <div className="bg-[#222321] text-[#F4F0E8] rounded-xl p-6 space-y-3">
              <div className="text-xs font-mono text-[#D69A4A]">CANLI İMALAT BÜTÇESİ</div>
              <div className="font-editorial text-3xl tabular-nums">
                {cost.totalCostTl.toLocaleString('tr-TR')} ₺
              </div>
              <div className="pt-3 border-t border-[#F4F0E8]/14 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#F4F0E8]/70">Net / Brüt Hacim</span>
                  <span className="font-mono tabular-nums">
                    {cost.netM3.toFixed(4)} / {cost.grossM3.toFixed(4)} m³
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F4F0E8]/70">Tahmini Ağırlık</span>
                  <span className="font-mono tabular-nums">{cost.weightKg.toFixed(1)} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F4F0E8]/70">Toplam Yüzey Alanı</span>
                  <span className="font-mono tabular-nums">{cost.areaM2.toFixed(2)} m²</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F4F0E8]/70">Kereste · Cila · Donanım</span>
                  <span className="font-mono tabular-nums">
                    {cost.woodCostTl.toLocaleString('tr-TR')} · {cost.finishCostTl.toLocaleString('tr-TR')} ·{' '}
                    {cost.hardwareCostTl.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: 2D LEVHA PAFTASI & KESİM OPTİMİZASYONU */}
      {activeTab === 'pafta' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-5 items-end">
            <label className="md:col-span-5 block space-y-1 text-xs">
              <span className="text-[#595B55]">Plaka / Levha Ölçüsü</span>
              <select
                value={sheetPresetIdx}
                onChange={(e) => setSheetPresetIdx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-md bg-white border border-[#222321]/18 text-xs text-[#222321]"
              >
                {SHEET_PRESETS.map((p, i) => (
                  <option key={p.label} value={i}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-2 block space-y-1 text-xs">
              <span className="text-[#595B55]">Testere İzi (mm)</span>
              <input
                type="number"
                min={2}
                max={8}
                value={kerfMm}
                onChange={(e) => setKerfMm(Math.max(1, Number(e.target.value) || 4))}
                className="w-full px-3 py-2 rounded-md bg-white border border-[#222321]/18 font-mono text-xs"
              />
            </label>
            <div className="md:col-span-5 grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
                <div className="font-mono text-lg font-semibold text-[#222321]">{nesting.sheetCount}</div>
                <div className="text-[11px] text-[#595B55]">Levha</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
                <div className="font-mono text-lg font-semibold text-[#3E6B48]">%{nesting.efficiencyPct}</div>
                <div className="text-[11px] text-[#595B55]">Verimlilik</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
                <div className="font-mono text-lg font-semibold text-[#79543B]">%{nesting.wastePct}</div>
                <div className="text-[11px] text-[#595B55]">Fire</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Array.from({length: nesting.sheetCount}).map((_, sIdx) => {
              const sheetItems = nesting.placements.filter((p) => p.sheetIndex === sIdx);
              return (
                <div
                  key={sIdx}
                  className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-[#222321] font-semibold">
                      LEVHA #{sIdx + 1} ({nesting.sheetW} × {nesting.sheetH} mm)
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#595B55]">{sheetItems.length} parça</span>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-2 py-1 rounded border border-[#222321]/18 bg-white text-[11px] font-sans font-semibold text-[#222321] hover:border-[#D69A4A] cursor-pointer"
                      >
                        Yazdır
                      </button>
                    </div>
                  </div>
                  <svg
                    viewBox={`0 0 ${nesting.sheetW} ${nesting.sheetH}`}
                    className="w-full h-auto rounded border border-[#222321]/20 bg-[#272826]"
                  >
                    <rect
                      x={0}
                      y={0}
                      width={nesting.sheetW}
                      height={nesting.sheetH}
                      fill="#2B2C29"
                    />
                    {sheetItems.map((pl, idx) => {
                      const fill = PART_COLORS[idx % PART_COLORS.length];
                      const fontSize = Math.max(38, Math.min(82, Math.min(pl.w, pl.h) * 0.24));
                      const labelText = `${pl.kod} — ${pl.w}×${pl.h} mm (X:${pl.x}, Y:${pl.y})`;
                      return (
                        <g
                          key={`${pl.kod}-${idx}`}
                          onMouseEnter={() => setHoveredPartInfo(labelText)}
                          onMouseLeave={() => setHoveredPartInfo(null)}
                          className="cursor-pointer"
                        >
                          <title>{labelText}</title>
                          <rect
                            x={pl.x}
                            y={pl.y}
                            width={pl.w}
                            height={pl.h}
                            fill={fill}
                            stroke="#222321"
                            strokeWidth={8}
                          />
                          {pl.w > 180 && pl.h > 95 && (
                            <text
                              x={pl.x + pl.w / 2}
                              y={pl.y + pl.h / 2}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#222321"
                              fontSize={fontSize}
                              fontFamily="monospace"
                              fontWeight="700"
                            >
                              {pl.kod} ({pl.w}×{pl.h})
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                  <div className="text-[11px] font-mono text-[#595B55] min-h-[1.25rem]">
                    {hoveredPartInfo
                      ? `Seçili parça: ${hoveredPartInfo}`
                      : 'Küçük parçalar dahil tüm ölçüleri görmek için parçanın üzerine gel.'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: USTALIK DEFTERİ & PROFİL */}
      {activeTab === 'defter' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Rank Card & Ladder */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#222321] text-[#F4F0E8] rounded-xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-[#D69A4A]">AKTİF USTALIK RÜTBESİ</div>
                  <h2 className="font-editorial text-3xl mt-1">{tpSummary.rank.name}</h2>
                  <p className="text-xs text-[#F4F0E8]/72 mt-1">{tpSummary.rank.desc}</p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-3xl font-semibold text-[#D69A4A] tabular-nums">
                    {tpSummary.totalTp} TP
                  </div>
                  <div className="text-xs text-[#F4F0E8]/65">
                    {tpSummary.nextRank
                      ? `Sonraki: ${tpSummary.nextRank.name} (${tpSummary.nextRank.minTp} TP)`
                      : 'En üst ustalık seviyesi'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  ['Öğren Parkurları', `${tpSummary.trackTp} TP`],
                  ['Mobilya Planları', `${tpSummary.furnitureTp} TP`],
                  ['3B Makine Kılavuzları', `${tpSummary.machineTp} TP`],
                  ['Atölye Araçları', `${tpSummary.milestoneTp} TP`],
                ].map(([lbl, val]) => (
                  <div key={lbl} className="p-3 rounded-lg bg-[#F4F0E8]/6 border border-[#F4F0E8]/12">
                    <div className="text-[11px] text-[#F4F0E8]/65">{lbl}</div>
                    <div className="font-mono text-sm font-semibold text-[#F4F0E8] mt-0.5">{val}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Designs & Community Publications Showcase */}
            <div className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-editorial text-xl text-[#222321]">
                  Kendi Tasarımlarım ve Topluluk Yayınları
                </h3>
                <span className="font-mono text-xs text-[#79543B]">
                  {savedDesigns.length} kayıt · {savedDesigns.filter((d) => d.publishStatus === 'yayinda').length} yayında
                </span>
              </div>
              {savedDesigns.length === 0 ? (
                <p className="text-xs text-[#595B55]">
                  Fotoğraftan Tasarla bölümünde ürettiğin mobilyaları kaydettiğinde burada listelenir; editör onayıyla topluluk kütüphanesinde yayınlandığında ekstra Ustalık Puanı (TP) kazanırsın.
                </p>
              ) : (
                <div className="space-y-2">
                  {savedDesigns.slice(0, 6).map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-white border border-[#222321]/10"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#222321] truncate">{d.plan.title}</div>
                        <div className="text-xs text-[#595B55]">
                          {d.furnitureType} · {d.plan.dims.w}×{d.plan.dims.d}×{d.plan.dims.h} mm ·{' '}
                          <span className="font-semibold text-[#79543B]">
                            {d.publishStatus === 'yayinda'
                              ? 'Toplulukta Yayında'
                              : d.publishStatus === 'incelemede'
                                ? 'Editör İncelemesinde'
                                : 'Kişisel Tasarım'}
                          </span>
                        </div>
                      </div>
                      {onOpenIn3DWorkshop && (
                        <button
                          type="button"
                          onClick={() => onOpenIn3DWorkshop(d.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C2A24] text-white text-xs font-semibold hover:bg-[#263830] cursor-pointer shrink-0"
                        >
                          <Box className="w-3.5 h-3.5 text-[#E5B869]" />
                          <span>3B Atölyede Aç</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5-Rank Career Ladder */}
            <div className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-6 space-y-3">
              <h3 className="font-editorial text-xl text-[#222321]">Kariyer Merdiveni</h3>
              <div className="space-y-2">
                {USTALIK_RANKS.map((r) => {
                  const unlocked = tpSummary.totalTp >= r.minTp;
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between gap-4 px-4 py-3 rounded-lg border ${
                        unlocked
                          ? 'bg-[#F4F0E8] border-[#D69A4A]/50'
                          : 'bg-white/60 border-[#222321]/10 opacity-65'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#222321]">{r.name}</div>
                        <div className="text-xs text-[#595B55]">{r.desc}</div>
                      </div>
                      <span className="font-mono text-xs text-[#79543B] shrink-0">{r.minTp} TP</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Profile Edit + JSON Backup */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-6 space-y-4"
            >
              <h3 className="font-editorial text-xl text-[#222321]">Atölye Kimliği</h3>
              <label className="block space-y-1 text-xs">
                <span className="text-[#595B55]">Adın</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Örn. Emre Ünlenen"
                  className="w-full px-3 py-2 rounded-md bg-white border border-[#222321]/18 text-sm text-[#222321]"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[#595B55]">Atölye Adı</span>
                <input
                  type="text"
                  value={workshopName}
                  onChange={(e) => setWorkshopName(e.target.value)}
                  placeholder="Örn. Kuzey Ahşap Atölyesi"
                  className="w-full px-3 py-2 rounded-md bg-white border border-[#222321]/18 text-sm text-[#222321]"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#30312E] cursor-pointer"
              >
                Kaydet
              </button>
            </form>

            <div className="bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-6 space-y-3">
              <h3 className="font-editorial text-xl text-[#222321]">İlerleme Yedeği (JSON)</h3>
              <p className="text-xs text-[#595B55] leading-relaxed">
                Tüm 3B makine puanlarını, parkur görevlerini ve tamamlanan mobilya planlarını tek dosyada
                yedekleyip farklı bir tarayıcıya aktarabilirsin.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#D69A4A]" />
                  <span>JSON Yedeği İndir</span>
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#222321]/20 text-xs font-semibold text-[#222321] hover:border-[#D69A4A] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Yedek Yükle</span>
                </button>
              </div>
              {backupNotice && <p className="text-xs text-[#79543B] font-medium">{backupNotice}</p>}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
