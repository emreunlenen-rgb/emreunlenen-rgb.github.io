import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  buildAssemblyProject,
  rebuildProjectDims,
} from '../../engine/assembly/buildProject';
import {EXPORT_FORMATS} from '../../engine/assembly/exportFormats';
import {patchTalasAgentContext, resetWorkshopAgentContext} from '../../engine/talasAgentContext';
import {furnitureToTalasManual} from '../../engine/assembly/manual/furnitureToTalasManual';
import type {AssemblyProject} from '../../engine/assembly/types';
import {AssemblyScene, type AssemblySceneHandle} from './AssemblyScene';
import type {AccessibilitySettings} from '../AccessibilityPanel';

interface AssemblyInstructionStudioProps {
  furnitureId: string;
  a11y?: AccessibilitySettings;
  onBack?: () => void;
}

export function AssemblyInstructionStudio({furnitureId, a11y, onBack}: AssemblyInstructionStudioProps) {
  const sceneRef = useRef<AssemblySceneHandle | null>(null);
  const [widthMm, setWidthMm] = useState<number | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [explodePct, setExplodePct] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [selection, setSelection] = useState({
    pdf: true,
    html: false,
    png: false,
    glb: false,
    mp4: false,
    csv: false,
    json: false,
  });

  const project = useMemo(() => {
    const p = buildAssemblyProject(furnitureId, widthMm != null ? {w: widthMm} : undefined);
    return p;
  }, [furnitureId, widthMm]);

  const catalogManual = useMemo(() => furnitureToTalasManual(furnitureId), [furnitureId]);

  useEffect(() => {
    if (!project) return;
    patchTalasAgentContext({
      screenLabel: 'Üretim Kılavuzu · 3B Montaj Motoru',
      furnitureId: project.furnitureId,
      furnitureTitle: project.name,
      furnitureCode: project.furnitureCode,
      activeStep: stepIndex,
      maxStep: project.steps.length - 1,
      parts: project.source.parts.map((p) => ({
        kod: p.kod,
        ad: p.ad,
        adet: p.adet,
        boy: p.boy,
        en: p.en,
        kalinlik: p.kalinlik,
        aciSol: p.aciSol,
        aciSag: p.aciSag,
      })),
      currentPart: null,
      nextPart: null,
      measuredPartIndex: 0,
      completedSteps: [],
      lastCompletedPartIndex: null,
    });
    return () => resetWorkshopAgentContext();
  }, [project, stepIndex]);

  useEffect(() => {
    if (project && widthMm == null) setWidthMm(project.dims.w);
  }, [project, widthMm]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') setStepIndex((s) => Math.max(0, s - 1));
      if (e.key === 'ArrowRight') setStepIndex((s) => Math.min((project?.steps.length ?? 1) - 1, s + 1));
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project?.steps.length]);

  const step = project?.steps[stepIndex];

  const stepParts = useMemo(() => {
    if (!project || !step) return [];
    const codes = new Set(
      project.instances
        .filter((i) => step.highlightPartIds.includes(i.id) || step.partIds.includes(i.id))
        .map((i) => i.partCode)
    );
    return project.source.parts.filter((p) => codes.has(p.kod));
  }, [project, step]);

  const runExport = useCallback(
    async (sel: typeof selection) => {
      if (!project || !sceneRef.current) return;
      const hasAny =
        sel.pdf || sel.html || sel.png || sel.glb || sel.mp4 || sel.csv || sel.json;
      if (!hasAny) {
        setExportMsg('En az bir format işaretleyin.');
        return;
      }
      setExportBusy(true);
      setExportMsg(null);
      try {
        const guide = await import('../../engine/assembly/exportGuide');
        const files =
          sel.pdf &&
          !sel.html &&
          !sel.png &&
          !sel.glb &&
          !sel.mp4 &&
          !sel.csv &&
          !sel.json
            ? [await guide.buildMontajBookletDownload(project, sceneRef.current)]
            : await guide.buildProductionDownloads(project, {...sel, mp4: sel.mp4}, sceneRef.current);
        if (!files.length) {
          setExportMsg('Seçilen formatlar bu tarayıcıda üretilemedi (ör. video).');
          return;
        }
        await guide.downloadBlobsSequentially(files);
        setExportMsg(
          files.length === 1
            ? `${files[0].fileName} indirildi.`
            : `${files.length} dosya ayrı ayrı indirildi (arşiv/ZIP yok).`
        );
      } catch (e) {
        setExportMsg(e instanceof Error ? e.message : 'Dışa aktarma başarısız');
      } finally {
        setExportBusy(false);
      }
    },
    [project]
  );

  const onExport = useCallback(() => runExport(selection), [runExport, selection]);

  if (!project) {
    if (catalogManual) {
      return (
        <div className="p-8 max-w-xl text-[#1b1814]">
          <p className="text-xs uppercase tracking-wide text-[#7a6e62]">{catalogManual.sku}</p>
          <h1 className="text-2xl font-semibold mt-1">{catalogManual.name}</h1>
          <p className="text-[#5c5248] mt-2">
            Bu model için 3B montaj sahnesi yerine IKEA çizgisi tasarım ve üretim kitapçığı hazır. PDF içinde
            20 parça listesi, bağlantı elemanları ve 6 montaj adımı yer alır.
          </p>
          {catalogManual.designBullets && (
            <ul className="mt-4 space-y-2 text-sm text-[#4a4036] list-disc pl-5">
              {catalogManual.designBullets.slice(0, 4).map((b) => (
                <li key={b.slice(0, 40)}>{b}</li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="talas-btn-primary"
              disabled={exportBusy}
              onClick={async () => {
                setExportBusy(true);
                setExportMsg(null);
                try {
                  const guide = await import('../../engine/assembly/exportGuide');
                  const file = await guide.buildFurnitureGuideDownload(furnitureId);
                  const url = URL.createObjectURL(file.blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = file.fileName;
                  a.click();
                  URL.revokeObjectURL(url);
                  setExportMsg(`${file.fileName} indirildi.`);
                } catch (e) {
                  setExportMsg(e instanceof Error ? e.message : 'PDF oluşturulamadı');
                } finally {
                  setExportBusy(false);
                }
              }}
            >
              {exportBusy ? 'Hazırlanıyor…' : 'Tasarım kılavuzu (PDF) indir'}
            </button>
            {onBack && (
              <button type="button" className="talas-btn-secondary" onClick={onBack}>
                Kütüphaneye dön
              </button>
            )}
          </div>
          {exportMsg && <p className="mt-4 text-sm text-[#2d6a4f]">{exportMsg}</p>}
        </div>
      );
    }
    return (
      <div className="p-8 max-w-lg">
        <p className="text-[#4a4036]">
          Bu mobilya için montaj motoru henüz hazır değil veya veri eksik. Kütüphane uyumluluk raporunu
          kontrol edin.
        </p>
        {onBack && (
          <button type="button" className="mt-4 talas-btn-secondary" onClick={onBack}>
            Geri dön
          </button>
        )}
      </div>
    );
  }

  const explode01 = explodePct / 100;

  return (
    <div className="flex flex-col min-h-[calc(100dvh-118px)] h-[calc(100dvh-118px)] max-h-[calc(100dvh-118px)] bg-[#F5F2EC] text-[#1b1814] overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-[#e2dcd1] bg-[#faf7f2]">
        <StudioButton onClick={onBack} label="Geri" />
        <div className="flex-1 min-w-[200px]">
          <div className="text-xs uppercase tracking-wide text-[#7a6e62]">{project.furnitureCode}</div>
          <h1 className="text-lg font-semibold leading-tight">{project.name}</h1>
          <div className="text-sm text-[#5c5248]">
            Adım {stepIndex + 1} / {project.steps.length}
            {!project.validation.ok && (
              <span className="ml-2 text-amber-800">· Doğrulama uyarısı</span>
            )}
          </div>
        </div>
        <label className="text-sm flex items-center gap-2">
          Genişlik (mm)
          <input
            type="number"
            className="w-24 border border-[#ccc4b8] rounded-lg px-2 py-1 bg-white"
            value={widthMm ?? project.dims.w}
            min={800}
            max={2200}
            step={10}
            onChange={(e) => {
              const w = Number(e.target.value);
              setWidthMm(w);
              const next = rebuildProjectDims(project, {w});
              if (next && w !== project.dims.w) {
                setExportMsg('Ölçü değişti — kılavuz ve geometri yeniden hesaplandı.');
              }
            }}
          />
        </label>
        <button
          type="button"
          className="talas-btn-primary text-sm"
          disabled={exportBusy}
          onClick={async () => {
            if (!project || exportBusy) return;
            setExportBusy(true);
            setExportMsg(null);
            try {
              const {buildMontajBookletDownload} = await import('../../engine/assembly/exportGuide');
              const file = await buildMontajBookletDownload(project, sceneRef.current);
              const url = URL.createObjectURL(file.blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = file.fileName;
              a.click();
              URL.revokeObjectURL(url);
              setExportMsg(`${file.fileName} indirildi.`);
            } catch (e) {
              setExportMsg(e instanceof Error ? e.message : 'Kitapçık oluşturulamadı');
            } finally {
              setExportBusy(false);
            }
          }}
        >
          {exportBusy ? 'PDF hazırlanıyor…' : 'PDF montaj kitapçığı'}
        </button>
        <button
          type="button"
          className="talas-btn-secondary text-sm"
          onClick={() => setExportOpen(true)}
        >
          Tüm formatlar…
        </button>
      </header>

      <div className="flex flex-1 min-h-[min(52vh,520px)] flex-col lg:flex-row overflow-hidden">
        <main className="flex-[1.6] min-h-[280px] lg:min-h-0 relative bg-[#ebe6dc]">
          <AssemblyScene
            ref={sceneRef}
            project={project}
            stepIndex={stepIndex}
            explode01={explode01}
            playing={playing}
            playbackSpeed={speed}
            reducedMotion={!!a11y?.reducedMotion}
          />
        </main>
        <aside className="flex-1 max-w-md border-t lg:border-t-0 lg:border-l border-[#e2dcd1] bg-[#faf7f2] p-4 overflow-auto">
          <h2 className="font-semibold text-base">{step?.title}</h2>
          <p className="text-sm text-[#4a4036] mt-1">{step?.summary}</p>
          {project.validation.messages.length > 0 && (
            <ul className="mt-2 text-xs text-amber-900 list-disc pl-4">
              {project.validation.messages.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
          <section className="mt-4">
            <h3 className="text-sm font-semibold">Bu adımda parçalar</h3>
            <ul className="text-sm mt-1 space-y-1">
              {stepParts.length ? (
                stepParts.map((p) => (
                  <li key={p.kod}>
                    {p.kod} — {p.ad} ×{p.adet}
                  </li>
                ))
              ) : (
                <li className="text-[#7a6e62]">Yalnızca kontrol / genel görünüm</li>
              )}
            </ul>
          </section>
          <section className="mt-4">
            <h3 className="text-sm font-semibold">Araçlar</h3>
            <ul className="text-sm mt-1 list-disc pl-4">
              {project.tools.slice(0, 5).map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
          {project.safety && (
            <p className="mt-4 text-xs text-[#6b4a32] border-l-2 border-amber-600 pl-2">{project.safety}</p>
          )}
        </aside>
      </div>

      <footer className="border-t border-[#e2dcd1] px-4 py-3 bg-[#faf7f2] space-y-2">
        <label className="flex items-center gap-3 text-sm">
          <span className="w-20 shrink-0">Patlatma</span>
          <input
            type="range"
            min={0}
            max={100}
            value={explodePct}
            onChange={(e) => setExplodePct(Number(e.target.value))}
            className="flex-1"
            aria-valuetext={`%${explodePct}`}
          />
          <span className="w-10 text-right tabular-nums">%{explodePct}</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <StudioButton
            label="Önceki"
            onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
            disabled={stepIndex === 0}
          />
          <StudioButton
            label={playing ? 'Duraklat' : 'Oynat'}
            onClick={() => setPlaying((p) => !p)}
          />
          <StudioButton
            label="Sonraki"
            onClick={() => setStepIndex((s) => Math.min(project.steps.length - 1, s + 1))}
            disabled={stepIndex >= project.steps.length - 1}
          />
          <label className="text-sm flex items-center gap-1">
            Hız
            <select
              className="border rounded-lg px-2 py-1 bg-white"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            >
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
            </select>
          </label>
          <StudioButton label="Kamerayı sıfırla" onClick={() => sceneRef.current?.resetCamera()} />
          <p className="text-[11px] text-[#7a6f63] leading-snug">
            Sürükle: döndür · Sağ tık / Shift: kaydır · Tekerlek: zoom
          </p>
        </div>
      </footer>

      {exportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" role="dialog">
          <div className="bg-[#faf7f2] max-w-md w-full rounded-2xl border border-[#ddd5c8] p-5 shadow-xl">
            <h2 className="font-semibold text-lg">Dosyaları indir</h2>
            <p className="text-sm text-[#5c5248] mt-1">
              Her format kendi dosyası olarak iner; ZIP arşivi oluşturulmaz. Birden fazla seçimde tarayıcı sırayla
              indirmeyi başlatır.
            </p>
            <div className="mt-3 space-y-2 max-h-48 overflow-auto">
              {EXPORT_FORMATS.map((f) => (
                <label key={f.id} className="flex gap-2 text-sm items-start">
                  <input
                    type="checkbox"
                    checked={(selection as Record<string, boolean>)[f.id] ?? false}
                    disabled={!f.supported}
                    onChange={(e) => setSelection((s) => ({...s, [f.id]: e.target.checked}))}
                  />
                  <span>
                    {f.label}
                    {f.note && <span className="block text-xs text-[#7a6e62]">{f.note}</span>}
                  </span>
                </label>
              ))}
            </div>
            {exportMsg && <p className="text-sm mt-2 text-[#3d5c45]">{exportMsg}</p>}
            <div className="mt-4 flex gap-2 justify-end">
              <button type="button" className="talas-btn-secondary" onClick={() => setExportOpen(false)}>
                Kapat
              </button>
              <button
                type="button"
                className="talas-btn-primary"
                disabled={exportBusy}
                onClick={onExport}
              >
                {exportBusy ? 'Hazırlanıyor…' : 'İndir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StudioButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="px-3 py-1.5 text-sm rounded-lg border border-[#ccc4b8] bg-white disabled:opacity-40"
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}