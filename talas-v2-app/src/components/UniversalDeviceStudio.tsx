import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  GraduationCap,
  Layers,
  List,
  Lock,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Unlock,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Upload,
} from 'lucide-react';
import type {ProductEntry} from '../data/catalog';
import {
  buildUniversalCurriculum,
  INITIAL_UNIVERSAL_STATE,
  type UniversalControlPoint,
  type UniversalMachineState,
} from '../data/universalCurriculum';
import type {GlbModelSource} from '../engine/glbModelStore';
import type {SimulationPhase} from '../engine/machineSimulationEngine';
import {
  computeToolScore,
  getToolProgress,
  saveToolProgress,
  type ToolLearningProgress,
} from '../engine/progressStore';
import {soundEngine} from '../engine/soundEngine';
import type {CameraTargetRequest} from './BoschGts254Viewport';
import {GlbStudioModal} from './GlbStudioModal';
import {UniversalDeviceViewport} from './UniversalDeviceViewport';

type StudioMode = 'discover' | 'learn' | 'practice' | 'exam';

interface UniversalDeviceStudioProps {
  product: ProductEntry;
  onBack: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  fontScale: 'normal' | 'large' | 'xlarge';
  onCycleFontScale: () => void;
}

const CAMERA_PRESETS: Array<{
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}> = [
  {id: 'default', label: 'Varsayılan', position: [0.86, 0.78, 0.92], target: [0.02, 0.42, 0.0]},
  {id: 'top', label: 'Üstten', position: [0.02, 1.32, 0.12], target: [0.0, 0.40, 0.0]},
  {id: 'front', label: 'Ön Panel', position: [0.0, 0.56, 0.92], target: [0.0, 0.42, 0.04]},
  {id: 'rear', label: 'Arka', position: [0.18, 0.62, -0.92], target: [0.0, 0.42, -0.04]},
];

const SIM_PHASE_LABELS: Record<SimulationPhase, string> = {
  idle: '',
  spinup: 'Motor / mekanizma devreye giriyor…',
  operating: 'Çalışma döngüsü aktif — parça ve koruyucu hareketi izleniyor…',
  spindown: 'İşlem tamamlandı, cihaz güvenle duruyor…',
  complete: 'Çalışma simülasyonu başarıyla tamamlandı.',
};

export function UniversalDeviceStudio({
  product,
  onBack,
  highContrast,
  onToggleHighContrast,
  fontScale,
  onCycleFontScale,
}: UniversalDeviceStudioProps) {
  const curriculum = useMemo(() => buildUniversalCurriculum(product), [product]);
  const studioRootRef = useRef<HTMLDivElement | null>(null);

  const [machineState, setMachineState] = useState<UniversalMachineState>(curriculum.initialState);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [showPartListDrawer, setShowPartListDrawer] = useState(false);
  const [showAccessibilityMenu, setShowAccessibilityMenu] = useState(false);
  const [lowDetailMode, setLowDetailMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const [simulationRunNonce, setSimulationRunNonce] = useState(0);
  const [simPhase, setSimPhase] = useState<SimulationPhase>('idle');
  const [simProgress, setSimProgress] = useState(0);

  // Photorealistic .GLB Studio Pipeline State
  const [showGlbModal, setShowGlbModal] = useState(false);
  const [activeGlbSource, setActiveGlbSource] = useState<GlbModelSource | null>(null);
  const [glbReloadNonce, setGlbReloadNonce] = useState(0);
  const [calibratingPartId, setCalibratingPartId] = useState<string | null>(null);

  const [progress, setProgress] = useState<ToolLearningProgress>(() =>
    getToolProgress(product.slug)
  );
  const [mode, setMode] = useState<StudioMode>(() => getToolProgress(product.slug).lastMode);

  const [discoveryIndex, setDiscoveryIndex] = useState(0);
  const [discoveryFeedback, setDiscoveryFeedback] = useState<{
    kind: 'ok' | 'hint';
    text: string;
  } | null>(null);

  const [predictIndex, setPredictIndex] = useState(0);
  const [predictFeedback, setPredictFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceFeedback, setPracticeFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [examIndex, setExamIndex] = useState(0);
  const [examFeedback, setExamFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest | null>(null);
  const camNonceRef = useRef(1);

  // Reset per-product studio state if product changes
  useEffect(() => {
    const loaded = getToolProgress(product.slug);
    setProgress(loaded);
    setMode(loaded.lastMode);
    setMachineState(curriculum.initialState);
    setSelectedPartId(null);
    setDiscoveryIndex(0);
    setDiscoveryFeedback(null);
    setPredictIndex(0);
    setPredictFeedback(null);
    setPracticeIndex(0);
    setPracticeFeedback(null);
    setExamIndex(0);
    setExamFeedback(null);
    setSimulationRunNonce(0);
    setSimPhase('idle');
    setSimProgress(0);
  }, [product.slug, curriculum.initialState]);

  const isSimRunning =
    simPhase === 'spinup' || simPhase === 'operating' || simPhase === 'spindown';

  const triggerLiveMachineSimulation = useCallback(() => {
    setSimulationRunNonce((n) => n + 1);
    soundEngine.playMachineOperationCycle(curriculum.profile.durationSec);
  }, [curriculum.profile.durationSec]);

  const stopLiveMachineSimulation = useCallback(() => {
    setSimulationRunNonce(0);
    setSimPhase('idle');
    setSimProgress(0);
  }, []);

  const handleRunSafePreview = useCallback(() => {
    if (isSimRunning) {
      stopLiveMachineSimulation();
      return;
    }
    setMachineState((prev) => ({
      ...prev,
      guardRaisedDeg: 0,
      guideLocked: true,
      explodedFactor: 0,
      primaryParam: Math.max(30, prev.primaryParam),
    }));
    triggerLiveMachineSimulation();
  }, [isSimRunning, stopLiveMachineSimulation, triggerLiveMachineSimulation]);

  const score = useMemo(
    () => computeToolScore(progress, curriculum.controlPoints.length),
    [progress, curriculum.controlPoints.length]
  );

  const selectedPart: UniversalControlPoint | undefined = useMemo(
    () => curriculum.controlPoints.find((c) => c.id === selectedPartId),
    [selectedPartId, curriculum.controlPoints]
  );

  const relatedPartIds = useMemo(() => selectedPart?.dependencies ?? [], [selectedPart]);

  const hoveredPartName = useMemo(
    () => curriculum.controlPoints.find((c) => c.id === hoveredPartId)?.name ?? null,
    [hoveredPartId, curriculum.controlPoints]
  );

  const persistProgress = useCallback(
    (updater: (prev: ToolLearningProgress) => ToolLearningProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        return saveToolProgress(next);
      });
    },
    []
  );

  const focusCamera = useCallback(
    (position: [number, number, number], target: [number, number, number]) => {
      camNonceRef.current += 1;
      setCameraRequest({position, target, nonce: camNonceRef.current});
    },
    []
  );

  const loadPracticeScenario = useCallback(
    (index: number) => {
      const scenario = curriculum.practiceScenarios[index];
      if (!scenario) return;
      stopLiveMachineSimulation();
      setPracticeIndex(index);
      setPracticeFeedback(null);
      setMachineState({
        ...scenario.initialState,
        explodedFactor: scenario.initialState.explodedFactor ?? 0,
      });
      focusCamera(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target);
    },
    [curriculum.practiceScenarios, focusCamera, stopLiveMachineSimulation]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    stopLiveMachineSimulation();
    setMode(nextMode);
    setDockCollapsed(false);
    setDiscoveryFeedback(null);
    setPredictFeedback(null);
    setPracticeFeedback(null);
    setExamFeedback(null);
    persistProgress((prev) => ({...prev, lastMode: nextMode}));

    if (nextMode === 'practice') {
      loadPracticeScenario(practiceIndex);
    } else if (nextMode === 'learn') {
      const q = curriculum.predictQuestions[predictIndex];
      const cp = curriculum.controlPoints.find((c) => c.id === q?.partId);
      if (cp) {
        setSelectedPartId(cp.id);
        focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
      }
    }
  };

  const handlePartSelected = useCallback(
    (partId: string | null) => {
      setSelectedPartId(partId);
      setShowTechDetails(false);
      if (!partId) return;

      soundEngine.playSelect();

      const cp = curriculum.controlPoints.find((c) => c.id === partId);
      if (cp) {
        focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
      }

      persistProgress((prev) => {
        if (prev.inspectedPartIds.includes(partId)) return prev;
        return {...prev, inspectedPartIds: [...prev.inspectedPartIds, partId]};
      });

      if (mode === 'discover') {
        const mission = curriculum.discoveryMissions[discoveryIndex];
        if (mission) {
          if (mission.targetPartId === partId) {
            soundEngine.playSuccess();
            setDiscoveryFeedback({
              kind: 'ok',
              text: `Doğru! ${cp?.name ?? 'Parça'} başarıyla tespit edildi.`,
            });
            persistProgress((prev) => ({
              ...prev,
              completedDiscoveryIds: prev.completedDiscoveryIds.includes(mission.id)
                ? prev.completedDiscoveryIds
                : [...prev.completedDiscoveryIds, mission.id],
            }));
          } else {
            setDiscoveryFeedback({
              kind: 'hint',
              text: `Seçtiğin parça: ${cp?.name.split('(')[0].trim()}. İpucu: ${mission.hint}`,
            });
          }
        }
      }

      if (mode === 'practice') {
        const scenario = curriculum.practiceScenarios[practiceIndex];
        if (scenario && scenario.kind === 'fault') {
          if (scenario.faultPartId === partId) {
            soundEngine.playSuccess();
            setPracticeFeedback({
              kind: 'ok',
              text: 'Hatalı güvenlik ayarı başarıyla tespit edildi ve güvenli konuma alındı!',
            });
            setMachineState((prev) => ({
              ...prev,
              guardRaisedDeg: 0,
              guideLocked: true,
            }));
            persistProgress((prev) => ({
              ...prev,
              completedPracticeIds: prev.completedPracticeIds.includes(scenario.id)
                ? prev.completedPracticeIds
                : [...prev.completedPracticeIds, scenario.id],
            }));
          } else {
            soundEngine.playWarning();
            setPracticeFeedback({
              kind: 'err',
              text: `Bu parça hatanın kaynağı değil. İpucu: ${scenario.hint}`,
            });
          }
        }
      }
    },
    [
      mode,
      discoveryIndex,
      practiceIndex,
      curriculum.controlPoints,
      curriculum.discoveryMissions,
      curriculum.practiceScenarios,
      focusCamera,
      persistProgress,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'r' || e.key === 'R') {
        focusCamera(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target);
      } else if (e.key === 'Escape') {
        setShowPartListDrawer(false);
        setShowAccessibilityMenu(false);
        setSelectedPartId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusCamera]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && studioRootRef.current) {
        await studioRootRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in sandboxed iframes
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const activeDiscovery = curriculum.discoveryMissions[discoveryIndex];
  const activePredict = curriculum.predictQuestions[predictIndex];
  const activePractice = curriculum.practiceScenarios[practiceIndex];
  const activeExam = curriculum.examQuestions[examIndex];
  const {paramLabels} = curriculum;

  const practiceSetupCheck = useMemo(() => {
    if (mode !== 'practice' || !activePractice || activePractice.kind !== 'simulation') {
      return null;
    }
    return activePractice.validate(machineState);
  }, [mode, activePractice, machineState]);

  return (
    <div
      ref={studioRootRef}
      className="relative w-screen h-screen overflow-hidden bg-[#181917] text-[#F4F0E8] flex flex-col"
    >
      {/* TOP BAR */}
      <header className="hc-dark shrink-0 h-14 px-4 sm:px-5 bg-[#191A18] border-b border-[#F4F0E8]/10 flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#D8BE98] hover:text-[#F4F0E8] px-3 py-1.5 rounded-md border border-[#F4F0E8]/15 hover:border-[#D69A4A] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Atölye</span>
          </button>

          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              !dockCollapsed
                ? 'border-[#D69A4A]/60 text-[#F4F0E8] bg-[#252623]'
                : 'border-[#F4F0E8]/16 text-[#D8BE98] hover:border-[#D69A4A]'
            }`}
            aria-label={dockCollapsed ? 'Sağ eğitim panelini aç' : 'Sağ eğitim panelini gizle'}
          >
            {dockCollapsed ? (
              <>
                <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Paneli Aç</span>
              </>
            ) : (
              <>
                <PanelRightClose className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Paneli Gizle</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-xs shrink-0"
              style={{backgroundColor: product.palette.primary}}
              aria-hidden="true"
            />
            <h1 className="font-editorial text-lg font-medium tracking-tight text-[#F4F0E8] truncate">
              {product.fullName}
            </h1>
            <span className="hidden md:inline text-xs text-[#F4F0E8]/55 whitespace-nowrap truncate">
              · {product.typeName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            className="hidden sm:flex items-center gap-2 text-sm text-[#D8BE98] tabular-nums"
            aria-label={`Öğrenme puanı ${score.total} bölü 100`}
          >
            <span className="font-semibold text-[#F4F0E8]">{score.total}</span>
            <span className="text-[#F4F0E8]/55">/ 100 puan</span>
          </div>

          <button
            type="button"
            onClick={() => setShowGlbModal(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
              activeGlbSource
                ? 'bg-[#526B46] text-[#F4F0E8] border-[#6F8E60]'
                : 'border-[#D69A4A]/65 text-[#D8BE98] hover:bg-[#252623]'
            }`}
            title="Gerçekçi .GLB 3B model yükle veya referans görselleri incele"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{activeGlbSource ? 'Gerçek .GLB Aktif' : 'Gerçek 3B (.GLB)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPartListDrawer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
              showPartListDrawer
                ? 'bg-[#D69A4A] text-[#222321] border-[#D69A4A]'
                : 'border-[#F4F0E8]/18 text-[#F4F0E8]/90 hover:border-[#D69A4A]'
            }`}
            aria-expanded={showPartListDrawer}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline">Parça Listesi</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            className="p-2 rounded-md border border-[#F4F0E8]/18 text-[#F4F0E8]/90 hover:border-[#D69A4A] transition-colors"
            aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowAccessibilityMenu((v) => !v)}
            className={`p-2 rounded-md border transition-colors ${
              showAccessibilityMenu
                ? 'bg-[#D69A4A] text-[#222321] border-[#D69A4A]'
                : 'border-[#F4F0E8]/18 text-[#F4F0E8]/90 hover:border-[#D69A4A]'
            }`}
            aria-label="Görünüm ve erişilebilirlik ayarları"
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="p-2 rounded-md border border-[#F4F0E8]/18 text-[#F4F0E8]/90 hover:border-[#D69A4A] transition-colors"
            aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* SPLIT STUDIO: WIDE LEFT PEPPERCORN 3D STAGE + RIGHT CONTROLS PANEL */}
      <div className="flex-1 min-h-0 flex flex-col-reverse md:flex-row-reverse overflow-hidden bg-[#181917]">
        {/* RIGHT SIDEBAR */}
        {!dockCollapsed && (
          <aside
            aria-label="Eğitim ve kontrol paneli"
            className="hc-surface w-full h-[46vh] md:h-full md:w-[372px] lg:w-[400px] xl:w-[424px] shrink-0 bg-[#FAF8F3] text-[#222321] border-t md:border-t-0 md:border-l border-[#222321]/14 flex flex-col z-20"
          >
            <nav
              role="tablist"
              aria-label="Öğrenme aşamaları"
              className="grid grid-cols-4 bg-[#F1ECE1] border-b border-[#222321]/10 shrink-0"
            >
              {(
                [
                  {
                    id: 'discover',
                    label: 'Keşfet',
                    count: `${progress.completedDiscoveryIds.length}/5`,
                    icon: Compass,
                  },
                  {
                    id: 'learn',
                    label: 'Öğren',
                    count: `${progress.completedPredictIds.length}/5`,
                    icon: BookOpen,
                  },
                  {
                    id: 'practice',
                    label: 'Dene',
                    count: `${progress.completedPracticeIds.length}/6`,
                    icon: Wrench,
                  },
                  {
                    id: 'exam',
                    label: 'Sınav',
                    count: `${progress.completedExamIds.length}/4`,
                    icon: GraduationCap,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleModeChange(tab.id)}
                    className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FAF8F3] text-[#222321]'
                        : 'text-[#595B55] hover:text-[#222321] hover:bg-[#EBE5D8]/60'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-[#79543B]' : 'text-[#73756E]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[13px]">{tab.label}</span>
                    </div>
                    <span className="text-[11px] font-normal text-[#6C6E68] tabular-nums">
                      {tab.count}
                    </span>
                    {active && (
                      <span
                        className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-[#D69A4A] rounded-full"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Live Simulation Progress Banner */}
              {(isSimRunning || simPhase === 'complete') && (
                <div className="px-4 py-3 rounded-lg bg-[#1E1F1D] text-[#F4F0E8] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium">
                    <span className="truncate">{SIM_PHASE_LABELS[simPhase]}</span>
                    <span className="font-mono tabular-nums text-[#D8BE98]">
                      %{Math.round(simProgress * 100)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F4F0E8]/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#D69A4A] transition-all duration-150"
                      style={{width: `${Math.round(simProgress * 100)}%`}}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={
                        isSimRunning ? stopLiveMachineSimulation : triggerLiveMachineSimulation
                      }
                      className="px-3 py-1.5 rounded-md bg-[#F4F0E8] text-[#222321] text-xs font-semibold hover:bg-[#D8BE98]"
                    >
                      {isSimRunning ? 'Durdur' : 'Tekrar İzle'}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 1: KEŞFET */}
              {mode === 'discover' && activeDiscovery && (
                <div className="space-y-5">
                  <div className="bg-[#F4F0E8] border border-[#222321]/10 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-[#6B6D67]">
                        <span className="font-semibold text-[#79543B]">
                          Keşif Görevi {discoveryIndex + 1} / {curriculum.discoveryMissions.length}
                        </span>
                        {progress.completedDiscoveryIds.includes(activeDiscovery.id) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#4D6A42] font-medium">Tamamlandı</span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={discoveryIndex === 0}
                          onClick={() => {
                            setDiscoveryIndex((i) => Math.max(0, i - 1));
                            setDiscoveryFeedback(null);
                          }}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 bg-[#FAF8F3] text-[#222321] hover:bg-[#EBE5D8] disabled:opacity-35"
                          aria-label="Önceki görev"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={discoveryIndex === curriculum.discoveryMissions.length - 1}
                          onClick={() => {
                            setDiscoveryIndex((i) =>
                              Math.min(curriculum.discoveryMissions.length - 1, i + 1)
                            );
                            setDiscoveryFeedback(null);
                          }}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#222321] text-[#F4F0E8] hover:bg-[#30312E] disabled:opacity-35"
                          aria-label="Sonraki görev"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[15px] font-medium text-[#222321] leading-snug">
                      {activeDiscovery.prompt}
                    </p>

                    {discoveryFeedback ? (
                      <p
                        className={`text-sm leading-relaxed ${
                          discoveryFeedback.kind === 'ok' ? 'text-[#3D5C33]' : 'text-[#8C5621]'
                        }`}
                      >
                        {discoveryFeedback.text}
                      </p>
                    ) : (
                      <p className="text-xs text-[#5C5E58] leading-relaxed">
                        Soldaki 3B modeli döndürerek parçayı bul ve üzerine dokun. Yakınlaşmak için
                        çift tıklayabilirsin.
                      </p>
                    )}
                  </div>

                  {/* Docked Part Inspector */}
                  {selectedPart ? (
                    <section
                      aria-label={`Seçili parça: ${selectedPart.name}`}
                      className="border border-[#222321]/14 bg-[#FFFFFF] rounded-lg p-4 space-y-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#79543B] font-medium">
                            {curriculum.profile.labelTr}
                          </div>
                          <h2 className="font-editorial text-lg text-[#222321] leading-snug mt-0.5">
                            {selectedPart.name}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedPartId(null)}
                          className="p-1 text-[#595B55] hover:text-[#222321]"
                          aria-label="Parça seçimini temizle"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-sm text-[#3F413C] leading-relaxed">
                        {selectedPart.function}
                      </p>

                      <div className="pt-3 border-t border-[#222321]/10 space-y-3">
                        {(selectedPart.id === 'active-head' ||
                          selectedPart.id === 'primary-adjust') && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>{paramLabels.primaryLabel}</span>
                              <span className="font-mono tabular-nums text-[#79543B]">
                                {machineState.primaryParam} {paramLabels.primaryUnit}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={machineState.primaryParam}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  primaryParam: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'secondary-adjust' && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>{paramLabels.secondaryLabel}</span>
                              <span className="font-mono tabular-nums text-[#79543B]">
                                {machineState.secondaryParam}
                                {paramLabels.secondaryUnit}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={45}
                              value={machineState.secondaryParam}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  secondaryParam: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'safety-guard' && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>{paramLabels.guardLabel}</span>
                              <span className="font-mono tabular-nums text-[#79543B]">
                                {machineState.guardRaisedDeg}°
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={45}
                              value={machineState.guardRaisedDeg}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  guardRaisedDeg: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'guide-assembly' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-[#30312E]">
                                {paramLabels.guideLabel}:{' '}
                                <strong className="font-mono text-[#79543B]">
                                  {machineState.guideParam} {paramLabels.guideUnit}
                                </strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextLock = !machineState.guideLocked;
                                  soundEngine.playLatch(nextLock);
                                  setMachineState((s) => ({...s, guideLocked: nextLock}));
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border ${
                                  machineState.guideLocked
                                    ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                                    : 'bg-[#EBE5D8] text-[#222321] border-[#D69A4A]'
                                }`}
                              >
                                {machineState.guideLocked ? (
                                  <>
                                    <Lock className="w-3.5 h-3.5" /> Kilitli
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="w-3.5 h-3.5" /> Serbest
                                  </>
                                )}
                              </button>
                            </div>
                            <input
                              type="range"
                              min={10}
                              max={100}
                              disabled={machineState.guideLocked}
                              value={machineState.guideParam}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  guideParam: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer disabled:opacity-40"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'power-control' && (
                          <button
                            type="button"
                            onClick={handleRunSafePreview}
                            className="w-full py-2.5 px-3.5 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-medium hover:bg-[#30312E] inline-flex items-center justify-center gap-2"
                          >
                            <Play className="w-3.5 h-3.5 text-[#D69A4A]" />
                            <span>{curriculum.profile.actionVerbTr}</span>
                          </button>
                        )}

                        {selectedPart.dependencies.length > 0 && (
                          <div className="pt-1 text-xs text-[#595B55]">
                            <span>İlişkili parçalar: </span>
                            {selectedPart.dependencies.map((depId, i) => {
                              const dep = curriculum.controlPoints.find((c) => c.id === depId);
                              if (!dep) return null;
                              return (
                                <span key={depId}>
                                  {i > 0 && ' · '}
                                  <button
                                    type="button"
                                    onClick={() => handlePartSelected(depId)}
                                    className="text-[#79543B] font-medium hover:underline"
                                  >
                                    {dep.name.split('(')[0].trim()}
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setShowTechDetails((v) => !v)}
                          className="text-xs font-medium text-[#79543B] hover:text-[#222321] inline-flex items-center gap-1"
                        >
                          <span>
                            {showTechDetails
                              ? 'Ayrıntıları gizle'
                              : 'Güvenlik kuralları ve teknik detay'}
                          </span>
                          {showTechDetails ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {showTechDetails && (
                          <div className="bg-[#F4F0E8] border border-[#222321]/10 rounded-md p-3 space-y-2 text-xs text-[#3F413C]">
                            <p>{selectedPart.description}</p>
                            <ul className="list-disc pl-4 space-y-1">
                              {selectedPart.safetyConditions.map((cond, i) => (
                                <li key={i}>{cond}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </section>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#595B55]">
                        <span className="font-semibold text-[#222321]">Cihaz Parçaları</span>
                        <span className="tabular-nums">
                          {progress.inspectedPartIds.length} / {curriculum.controlPoints.length}{' '}
                          incelendi
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {curriculum.controlPoints.map((cp, idx) => {
                          const inspected = progress.inspectedPartIds.includes(cp.id);
                          return (
                            <button
                              key={cp.id}
                              type="button"
                              onClick={() => handlePartSelected(cp.id)}
                              className="w-full text-left px-3 py-2 rounded-md border border-[#222321]/10 bg-[#FFFFFF] hover:border-[#D69A4A] hover:bg-[#F4F0E8] transition-colors flex items-center justify-between gap-2"
                            >
                              <span className="text-sm text-[#222321] truncate">
                                <span className="text-xs font-mono text-[#79543B] mr-2">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                {cp.name}
                              </span>
                              {inspected && (
                                <CheckCircle2
                                  className="w-4 h-4 text-[#526B46] shrink-0"
                                  aria-label="İncelendi"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ÖĞREN */}
              {mode === 'learn' && activePredict && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#79543B]">
                      Mekanik Soru {predictIndex + 1} / {curriculum.predictQuestions.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={predictIndex === 0}
                        onClick={() => {
                          const next = Math.max(0, predictIndex - 1);
                          setPredictIndex(next);
                          setPredictFeedback(null);
                          const cp = curriculum.controlPoints.find(
                            (c) => c.id === curriculum.predictQuestions[next].partId
                          );
                          if (cp) {
                            setSelectedPartId(cp.id);
                            focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
                          }
                        }}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 hover:bg-[#EBE5D8] disabled:opacity-35"
                        aria-label="Önceki soru"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={predictIndex === curriculum.predictQuestions.length - 1}
                        onClick={() => {
                          const next = Math.min(
                            curriculum.predictQuestions.length - 1,
                            predictIndex + 1
                          );
                          setPredictIndex(next);
                          setPredictFeedback(null);
                          const cp = curriculum.controlPoints.find(
                            (c) => c.id === curriculum.predictQuestions[next].partId
                          );
                          if (cp) {
                            setSelectedPartId(cp.id);
                            focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
                          }
                        }}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 hover:bg-[#EBE5D8] disabled:opacity-35"
                        aria-label="Sonraki soru"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[15px] font-medium text-[#222321] leading-relaxed">
                    {activePredict.question}
                  </p>

                  <div className="space-y-2.5">
                    {activePredict.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (opt.isCorrect) {
                            soundEngine.playSuccess();
                            setPredictFeedback({kind: 'ok', text: opt.feedback});
                            setMachineState((s) => ({...s, ...activePredict.demoAction}));
                            persistProgress((prev) => ({
                              ...prev,
                              completedPredictIds: prev.completedPredictIds.includes(
                                activePredict.id
                              )
                                ? prev.completedPredictIds
                                : [...prev.completedPredictIds, activePredict.id],
                            }));
                          } else {
                            soundEngine.playWarning();
                            setPredictFeedback({kind: 'err', text: opt.feedback});
                          }
                        }}
                        className="w-full text-left p-3.5 rounded-lg border border-[#222321]/14 bg-[#FFFFFF] hover:border-[#D69A4A] hover:bg-[#F4F0E8] text-sm text-[#222321] leading-snug transition-colors"
                      >
                        <span className="font-semibold text-[#79543B] mr-1.5">
                          {opt.id.toUpperCase()})
                        </span>
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {predictFeedback && (
                    <div
                      className={`text-sm px-4 py-3 rounded-lg border leading-relaxed ${
                        predictFeedback.kind === 'ok'
                          ? 'bg-[#E9F0E6] border-[#87917F]/50 text-[#2E4627]'
                          : 'bg-[#F8EFE2] border-[#D69A4A]/60 text-[#6D4217]'
                      }`}
                    >
                      {predictFeedback.text}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: DENE — INTERACTIVE SETUP + LIVE MACHINE ANIMATION */}
              {mode === 'practice' && activePractice && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#6B6D67]">
                      <span className="font-semibold text-[#79543B]">
                        {activePractice.kind === 'simulation' ? 'Sanal Uygulama' : 'Hata Tespiti'}{' '}
                        {practiceIndex + 1} / {curriculum.practiceScenarios.length}
                      </span>
                      {progress.completedPracticeIds.includes(activePractice.id) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#4D6A42] font-medium">Tamamlandı</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={practiceIndex === 0}
                        onClick={() => loadPracticeScenario(Math.max(0, practiceIndex - 1))}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 hover:bg-[#EBE5D8] disabled:opacity-35"
                        aria-label="Önceki senaryo"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={practiceIndex === curriculum.practiceScenarios.length - 1}
                        onClick={() =>
                          loadPracticeScenario(
                            Math.min(curriculum.practiceScenarios.length - 1, practiceIndex + 1)
                          )
                        }
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 hover:bg-[#EBE5D8] disabled:opacity-35"
                        aria-label="Sonraki senaryo"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#222321]">
                      {activePractice.title.replace(/^[^·]+·\s*/, '')}
                    </h3>
                    <p className="text-sm text-[#4E504B] leading-relaxed">{activePractice.brief}</p>
                    {practiceSetupCheck && !practiceSetupCheck.passed && (
                      <p className="text-xs text-[#6D4217] bg-[#F8EFE2] border border-[#D69A4A]/45 rounded-md px-3 py-2 leading-relaxed">
                        Başlangıç ayarları kasıtlı olarak güvensiz. Slayderları görev metnine göre
                        düzelt; üst şerit anlık değeri, hedef aralığı görevde yazar.
                      </p>
                    )}
                    {practiceSetupCheck?.passed && (
                      <p className="text-xs text-[#2E4627] bg-[#E9F0E6] border border-[#87917F]/45 rounded-md px-3 py-2">
                        Kurulum hedeflere uygun — «Dene ve Çalıştır» ile simülasyonu başlatabilirsin.
                      </p>
                    )}
                  </div>

                  {activePractice.kind === 'simulation' ? (
                    <div className="space-y-4 bg-[#F4F0E8] border border-[#222321]/10 rounded-lg p-4">
                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">
                            {paramLabels.primaryLabel}
                          </span>
                          <span className="font-semibold font-mono tabular-nums text-[#222321]">
                            {machineState.primaryParam} {paramLabels.primaryUnit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={machineState.primaryParam}
                          onChange={(e) =>
                            setMachineState((s) => ({...s, primaryParam: Number(e.target.value)}))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">
                            {paramLabels.secondaryLabel}
                          </span>
                          <span className="font-semibold font-mono tabular-nums text-[#222321]">
                            {machineState.secondaryParam}
                            {paramLabels.secondaryUnit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={45}
                          value={machineState.secondaryParam}
                          onChange={(e) =>
                            setMachineState((s) => ({
                              ...s,
                              secondaryParam: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">
                            {paramLabels.guardLabel}
                          </span>
                          <span className="font-semibold font-mono tabular-nums text-[#222321]">
                            {machineState.guardRaisedDeg}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={45}
                          value={machineState.guardRaisedDeg}
                          onChange={(e) =>
                            setMachineState((s) => ({
                              ...s,
                              guardRaisedDeg: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">
                            {paramLabels.guideLabel}{' '}
                            <strong className="font-mono text-[#222321] ml-1">
                              {machineState.guideParam} {paramLabels.guideUnit}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nl = !machineState.guideLocked;
                              soundEngine.playLatch(nl);
                              setMachineState((s) => ({...s, guideLocked: nl}));
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold border ${
                              machineState.guideLocked
                                ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                                : 'bg-[#FFFFFF] text-[#79543B] border-[#D69A4A]'
                            }`}
                          >
                            {machineState.guideLocked ? (
                              <>
                                <Lock className="w-3 h-3" /> Kilitli
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3 h-3" /> Serbest
                              </>
                            )}
                          </button>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          disabled={machineState.guideLocked}
                          value={machineState.guideParam}
                          onChange={(e) =>
                            setMachineState((s) => ({...s, guideParam: Number(e.target.value)}))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer disabled:opacity-40"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const res = activePractice.validate(machineState);
                          if (res.passed) {
                            setPracticeFeedback({kind: 'ok', text: res.feedback});
                            persistProgress((prev) => ({
                              ...prev,
                              completedPracticeIds: prev.completedPracticeIds.includes(
                                activePractice.id
                              )
                                ? prev.completedPracticeIds
                                : [...prev.completedPracticeIds, activePractice.id],
                            }));
                            triggerLiveMachineSimulation();
                          } else {
                            soundEngine.playWarning();
                            setPracticeFeedback({kind: 'err', text: res.feedback});
                          }
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 rounded-lg bg-[#222321] text-[#F4F0E8] text-sm font-semibold hover:bg-[#30312E] transition-colors"
                      >
                        <Play className="w-4 h-4 text-[#D69A4A]" />
                        <span>Dene ve Çalıştır</span>
                      </button>
                    </div>
                  ) : (
                    <div className="bg-[#F4F0E8] border border-[#222321]/10 rounded-lg p-4 text-sm text-[#4A4C47] leading-relaxed">
                      Soldaki 3B model üzerinde hatalı konumdaki parçayı bulup doğrudan tıkla.
                      <div className="mt-2 text-xs text-[#79543B] font-medium">
                        İpucu: {activePractice.hint}
                      </div>
                    </div>
                  )}

                  {practiceFeedback && (
                    <div
                      className={`text-sm px-4 py-3 rounded-lg border leading-relaxed ${
                        practiceFeedback.kind === 'ok'
                          ? 'bg-[#E9F0E6] border-[#87917F]/50 text-[#2E4627]'
                          : 'bg-[#F8EFE2] border-[#D69A4A]/60 text-[#6D4217]'
                      }`}
                    >
                      {practiceFeedback.text}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: SINAV */}
              {mode === 'exam' && activeExam && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#79543B]">
                      Sınav Sorusu {examIndex + 1} / {curriculum.examQuestions.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={examIndex === 0}
                        onClick={() => {
                          setExamIndex((i) => Math.max(0, i - 1));
                          setExamFeedback(null);
                        }}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 hover:bg-[#EBE5D8] disabled:opacity-35"
                        aria-label="Önceki sınav sorusu"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={examIndex === curriculum.examQuestions.length - 1}
                        onClick={() => {
                          setExamIndex((i) =>
                            Math.min(curriculum.examQuestions.length - 1, i + 1)
                          );
                          setExamFeedback(null);
                        }}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-[#222321]/16 hover:bg-[#EBE5D8] disabled:opacity-35"
                        aria-label="Sonraki sınav sorusu"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 text-center bg-[#F4F0E8] border border-[#222321]/10 rounded-lg p-2.5">
                    {[
                      {k: 'Parça', v: score.partKnowledge},
                      {k: 'İşlev', v: score.functionKnowledge},
                      {k: 'Mekanik', v: score.mechanicalGrasp},
                      {k: 'Dene', v: score.practiceScore},
                      {k: 'Güvenlik', v: score.safetyScore},
                    ].map((item) => (
                      <div key={item.k}>
                        <div className="text-[10px] text-[#6B6D67]">{item.k}</div>
                        <div className="text-xs font-semibold font-mono tabular-nums text-[#222321]">
                          {item.v}/20
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="text-[15px] font-medium text-[#222321] leading-relaxed">
                    {activeExam.question}
                  </p>

                  <div className="space-y-2.5">
                    {activeExam.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (opt.isCorrect) {
                            soundEngine.playSuccess();
                            setExamFeedback({kind: 'ok', text: opt.feedback});
                            persistProgress((prev) => ({
                              ...prev,
                              completedExamIds: prev.completedExamIds.includes(activeExam.id)
                                ? prev.completedExamIds
                                : [...prev.completedExamIds, activeExam.id],
                            }));
                          } else {
                            soundEngine.playWarning();
                            setExamFeedback({kind: 'err', text: opt.feedback});
                          }
                        }}
                        className="w-full text-left p-3.5 rounded-lg border border-[#222321]/14 bg-[#FFFFFF] hover:border-[#D69A4A] hover:bg-[#F4F0E8] text-sm text-[#222321] leading-snug transition-colors"
                      >
                        <span className="font-semibold text-[#79543B] mr-1.5">
                          {opt.id.toUpperCase()})
                        </span>
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {examFeedback && (
                    <div
                      className={`text-sm px-4 py-3 rounded-lg border leading-relaxed ${
                        examFeedback.kind === 'ok'
                          ? 'bg-[#E9F0E6] border-[#87917F]/50 text-[#2E4627]'
                          : 'bg-[#F8EFE2] border-[#D69A4A]/60 text-[#6D4217]'
                      }`}
                    >
                      {examFeedback.text}
                    </div>
                  )}

                  <p className="text-xs text-[#6B6D67] flex items-start gap-2 pt-1 leading-relaxed">
                    <ShieldAlert className="w-4 h-4 text-[#79543B] shrink-0 mt-0.5" />
                    <span>
                      Sanal sınav puanları atölye farkındalığı içindir; gerçek cihaz kullanım
                      belgesi yerine geçmez.
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* Sidebar Progress Footer */}
            <div className="shrink-0 px-5 py-3 bg-[#F1ECE1] border-t border-[#222321]/10 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex justify-between text-xs text-[#4E504B] mb-1">
                  <span>Genel İlerleme</span>
                  <span className="font-mono font-semibold tabular-nums text-[#222321]">
                    {score.total} / 100
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#222321]/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#D69A4A] transition-all duration-300"
                    style={{width: `${score.total}%`}}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDockCollapsed(true)}
                className="p-2 rounded-md text-[#595B55] hover:text-[#222321] hover:bg-[#EBE5D8]"
                title="Paneli gizle ve tam 3B sahneye geç"
                aria-label="Paneli gizle"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </div>
          </aside>
        )}

        {/* RIGHT WIDE 3D STAGE (Dark Peppercorn Atmosphere) */}
        <div className="relative flex-1 min-h-0 w-full bg-[#181917]">
          <UniversalDeviceViewport
            product={product}
            controlPoints={curriculum.controlPoints}
            machineState={machineState}
            selectedPartId={selectedPartId}
            relatedPartIds={relatedPartIds}
            cameraRequest={cameraRequest}
            lowDetailMode={lowDetailMode}
            simulationRunNonce={simulationRunNonce}
            glbReloadNonce={glbReloadNonce}
            calibratingPartId={calibratingPartId}
            onGlbSourceChange={setActiveGlbSource}
            onPinCalibrated={(partId) => {
              setCalibratingPartId(null);
              setSelectedPartId(partId);
            }}
            onSelectPart={handlePartSelected}
            onHoverPartChange={setHoveredPartId}
            onSimulationUpdate={(phase, pct) => {
              setSimPhase(phase);
              setSimProgress(pct);
            }}
          />

          {/* Top-Left Quiet Telemetry */}
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 pointer-events-none">
            <div className="flex items-center gap-2 flex-wrap">
              {dockCollapsed && (
                <button
                  type="button"
                  onClick={() => setDockCollapsed(false)}
                  className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FAF8F3] text-[#222321] text-xs font-semibold shadow-lg hover:bg-[#EBE5D8]"
                >
                  <PanelRightOpen className="w-3.5 h-3.5" />
                  <span>Paneli Aç</span>
                </button>
              )}
              <div className="text-xs text-[#F4F0E8]/85 bg-[#1B1C1A]/90 px-3 py-1.5 rounded-md border border-[#F4F0E8]/12 tabular-nums">
                {isSimRunning ? (
                  <span className="text-[#D69A4A] font-medium">
                    Çalışıyor · {SIM_PHASE_LABELS[simPhase]}
                  </span>
                ) : activeGlbSource ? (
                  <span className="text-[#C8DEC0]">
                    Gerçek .GLB Model ({activeGlbSource.fileName}) · Pinlere tıklayarak incele
                  </span>
                ) : (
                  <span>
                    Şematik Önizleme · {paramLabels.primaryLabel.split('/')[0].trim()}{' '}
                    {machineState.primaryParam} {paramLabels.primaryUnit} ·{' '}
                    {paramLabels.secondaryLabel.split('/')[0].trim()} {machineState.secondaryParam}
                    {paramLabels.secondaryUnit}
                  </span>
                )}
              </div>
              {calibratingPartId && (
                <div className="pointer-events-auto flex items-center gap-2 text-xs font-semibold bg-[#D69A4A] text-[#222321] px-3 py-1.5 rounded-md shadow-lg">
                  <span>
                    Pin Kalibrasyonu: Model üzerinde &ldquo;
                    {curriculum.controlPoints.find((c) => c.id === calibratingPartId)?.name}&rdquo;
                    noktasına tıklayın
                  </span>
                  <button
                    type="button"
                    onClick={() => setCalibratingPartId(null)}
                    className="underline"
                  >
                    İptal
                  </button>
                </div>
              )}
            </div>
            {hoveredPartName && !isSimRunning && (
              <div className="self-start text-xs font-medium text-[#222321] bg-[#FAF8F3] px-3 py-1 rounded-md shadow">
                {hoveredPartName}
              </div>
            )}
          </div>

          {/* Slim Floating Camera & Action Bar */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 max-w-[94%]">
            <div className="flex items-center gap-1 bg-[#1E1F1D]/95 border border-[#F4F0E8]/12 rounded-lg p-1 shadow-xl overflow-x-auto">
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => focusCamera(preset.position, preset.target)}
                  className="px-2.5 py-1.5 text-xs text-[#F4F0E8]/85 hover:text-[#F4F0E8] hover:bg-[#2E302C] rounded whitespace-nowrap transition-colors"
                >
                  {preset.label}
                </button>
              ))}
              <span className="w-px h-4 bg-[#F4F0E8]/14 mx-0.5 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() =>
                  setMachineState((s) => ({...s, explodedFactor: s.explodedFactor > 0.5 ? 0 : 1}))
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded whitespace-nowrap transition-colors ${
                  machineState.explodedFactor > 0.5
                    ? 'bg-[#D69A4A] text-[#222321] font-semibold'
                    : 'text-[#F4F0E8]/85 hover:bg-[#2E302C]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Parçaları Ayır</span>
              </button>
              <button
                type="button"
                onClick={handleRunSafePreview}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded whitespace-nowrap font-semibold transition-colors ${
                  isSimRunning
                    ? 'bg-[#C8232C] text-white'
                    : 'bg-[#D69A4A] text-[#222321] hover:bg-[#E2AA5E]'
                }`}
              >
                {isSimRunning ? (
                  <>
                    <Square className="w-3 h-3" /> Durdur
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" /> Çalıştır
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopLiveMachineSimulation();
                  setMachineState(INITIAL_UNIVERSAL_STATE);
                  setSelectedPartId(null);
                  focusCamera(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target);
                }}
                className="p-1.5 text-[#F4F0E8]/75 hover:text-[#F4F0E8]"
                title="Görünümü sıfırla (R)"
                aria-label="Görünümü ve ayarları sıfırla"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Accessibility & Performance Popover */}
          {showAccessibilityMenu && (
            <div
              role="dialog"
              aria-label="Erişilebilirlik ve görünüm ayarları"
              className="absolute top-4 right-4 z-30 w-72 bg-[#FAF8F3] text-[#222321] border border-[#222321]/18 rounded-lg p-4 shadow-xl text-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">Erişilebilirlik</span>
                <button
                  type="button"
                  onClick={() => setShowAccessibilityMenu(false)}
                  className="p-1 text-[#595B55] hover:text-[#222321]"
                  aria-label="Kapat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5 border-t border-[#222321]/10">
                <span>Yüksek Kontrast</span>
                <button
                  type="button"
                  onClick={onToggleHighContrast}
                  className={`px-3 py-1 rounded text-xs font-medium border ${
                    highContrast
                      ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                      : 'border-[#222321]/20 text-[#222321]'
                  }`}
                >
                  {highContrast ? 'Açık' : 'Kapalı'}
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5 border-t border-[#222321]/10">
                <span>Yazı Boyutu</span>
                <button
                  type="button"
                  onClick={onCycleFontScale}
                  className="px-3 py-1 rounded text-xs font-medium border border-[#222321]/20 hover:bg-[#EBE5D8]"
                >
                  {fontScale === 'normal'
                    ? 'Standart'
                    : fontScale === 'large'
                      ? 'Büyük'
                      : 'Çok Büyük'}
                </button>
              </div>
              <div className="flex items-center justify-between py-1.5 border-t border-[#222321]/10">
                <span>Performans Modu</span>
                <button
                  type="button"
                  onClick={() => setLowDetailMode((v) => !v)}
                  className={`px-3 py-1 rounded text-xs font-medium border ${
                    lowDetailMode
                      ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                      : 'border-[#222321]/20 text-[#222321]'
                  }`}
                >
                  {lowDetailMode ? 'Hafif' : 'Yüksek'}
                </button>
              </div>
              <a
                href={`/${product.relativeHtmlPath}`}
                className="block text-center py-2 rounded-md bg-[#EBE5D8] text-[#222321] text-xs font-medium hover:bg-[#D8BE98]/60"
              >
                Bağımsız HTML Sayfasını Aç
              </a>
            </div>
          )}

          {/* Accessible Part Index Drawer */}
          {showPartListDrawer && (
            <aside
              aria-label={`${product.fullName} parça listesi`}
              className="absolute top-4 right-4 bottom-20 z-30 w-80 max-w-[90vw] bg-[#FAF8F3] text-[#222321] border border-[#222321]/16 rounded-lg shadow-xl flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-[#222321]/12 flex items-center justify-between">
                <div>
                  <h2 className="font-editorial text-base text-[#222321]">Cihaz Parçaları</h2>
                  <p className="text-xs text-[#595B55]">
                    {progress.inspectedPartIds.length} / {curriculum.controlPoints.length} parça
                    incelendi
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPartListDrawer(false)}
                  className="p-1 text-[#595B55] hover:text-[#222321]"
                  aria-label="Parça listesini kapat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-[#222321]/8">
                {curriculum.controlPoints.map((cp, idx) => {
                  const inspected = progress.inspectedPartIds.includes(cp.id);
                  const isSelected = selectedPartId === cp.id;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => {
                        handlePartSelected(cp.id);
                        if (window.innerWidth < 768) setShowPartListDrawer(false);
                      }}
                      className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-2 ${
                        isSelected ? 'bg-[#EBE5D8]' : 'hover:bg-[#F4F0E8]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#222321] truncate">
                          <span className="text-xs font-mono text-[#79543B] mr-2">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {cp.name}
                        </div>
                      </div>
                      {inspected && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#526B46] shrink-0"
                          aria-label="İncelendi"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      </div>

      <GlbStudioModal
        open={showGlbModal}
        onClose={() => setShowGlbModal(false)}
        product={product}
        controlPoints={curriculum.controlPoints.map((cp) => ({id: cp.id, name: cp.name}))}
        activeGlbSource={activeGlbSource}
        calibratingPartId={calibratingPartId}
        onStartCalibration={(partId) => setCalibratingPartId(partId)}
        onGlbChanged={() => setGlbReloadNonce((n) => n + 1)}
      />
    </div>
  );
}
