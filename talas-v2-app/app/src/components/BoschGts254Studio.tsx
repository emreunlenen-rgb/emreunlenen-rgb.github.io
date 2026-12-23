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
import {
  BOSCH_GTS_254_CONTROL_POINTS,
  GTS254_DISCOVERY_MISSIONS,
  GTS254_MASTERY_QUESTIONS,
  GTS254_PRACTICE_SCENARIOS,
  GTS254_PREDICT_QUESTIONS,
  INITIAL_GTS254_STATE,
  type ControlPointSpec,
  type Gts254MachineState,
} from '../data/boschGts254';
import {getProductBySlug} from '../data/catalog';
import type {GlbModelSource} from '../engine/glbModelStore';
import {type SimulationPhase} from '../engine/machineSimulationEngine';
import {
  computeBoschGts254Score,
  getToolProgress,
  saveToolProgress,
  type ToolLearningProgress,
} from '../engine/progressStore';
import {soundEngine} from '../engine/soundEngine';
import {BoschGts254Viewport, type CameraTargetRequest} from './BoschGts254Viewport';
import {GlbStudioModal} from './GlbStudioModal';

type StudioMode = 'discover' | 'learn' | 'practice' | 'exam';

interface BoschGts254StudioProps {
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
  {id: 'default', label: 'Varsayılan', position: [1.22, 1.24, 1.34], target: [0.04, 0.64, 0.0]},
  {id: 'top', label: 'Üstten', position: [0.02, 2.05, 0.16], target: [0.04, 0.85, 0.0]},
  {id: 'front', label: 'Ön Panel', position: [0.0, 0.84, 1.38], target: [0.0, 0.68, 0.08]},
  {id: 'rear', label: 'Arka', position: [0.22, 0.94, -1.36], target: [0.0, 0.66, -0.04]},
];

const SIM_PHASE_LABELS: Record<SimulationPhase, string> = {
  idle: '',
  spinup: 'Bıçak devirleniyor…',
  operating: 'Ahşap güvenle kesiliyor — koruyucu yükseliyor ve talaş emiliyor…',
  spindown: 'Kesim bitti, bıçak güvenle duruyor…',
  complete: 'Kesim simülasyonu başarıyla tamamlandı.',
};

export function BoschGts254Studio({
  onBack,
  highContrast,
  onToggleHighContrast,
  fontScale,
  onCycleFontScale,
}: BoschGts254StudioProps) {
  const studioRootRef = useRef<HTMLDivElement | null>(null);
  const [machineState, setMachineState] = useState<Gts254MachineState>(INITIAL_GTS254_STATE);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [showPartListDrawer, setShowPartListDrawer] = useState(false);
  const [showAccessibilityMenu, setShowAccessibilityMenu] = useState(false);
  const [lowDetailMode, setLowDetailMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest | null>(null);

  // Live 3D Working Simulation State
  const [simulationRunNonce, setSimulationRunNonce] = useState(0);
  const [simPhase, setSimPhase] = useState<SimulationPhase>('idle');
  const [simProgress, setSimProgress] = useState(0);

  // Photorealistic .GLB Studio Pipeline State
  const boschProduct = useMemo(() => getProductBySlug('bosch-gts-254')!, []);
  const [showGlbModal, setShowGlbModal] = useState(false);
  const [activeGlbSource, setActiveGlbSource] = useState<GlbModelSource | null>(null);
  const [glbReloadNonce, setGlbReloadNonce] = useState(0);
  const [calibratingPartId, setCalibratingPartId] = useState<string | null>(null);

  const [progress, setProgress] = useState<ToolLearningProgress>(() =>
    getToolProgress('bosch-gts-254')
  );
  const [mode, setMode] = useState<StudioMode>(progress.lastMode || 'discover');

  // Gamification step states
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

  const score = useMemo(() => computeBoschGts254Score(progress), [progress]);

  const selectedPart: ControlPointSpec | undefined = useMemo(
    () => BOSCH_GTS_254_CONTROL_POINTS.find((p) => p.id === selectedPartId),
    [selectedPartId]
  );

  const hoveredPartName = useMemo(
    () => BOSCH_GTS_254_CONTROL_POINTS.find((p) => p.id === hoveredPartId)?.name ?? null,
    [hoveredPartId]
  );

  const relatedPartIds = useMemo(() => selectedPart?.dependencies ?? [], [selectedPart]);

  const focusCamera = useCallback(
    (position: [number, number, number], target: [number, number, number]) => {
      setCameraRequest({position, target, nonce: Date.now() + Math.random()});
    },
    []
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

  const triggerLiveMachineSimulation = useCallback(() => {
    setSelectedPartId(null);
    setMachineState((s) => ({...s, explodedFactor: 0, technicalWireframe: false}));
    soundEngine.playMachineOperationCycle(5.4);
    setSimulationRunNonce((n) => n + 1);
  }, []);

  const stopLiveMachineSimulation = useCallback(() => {
    setSimulationRunNonce(0);
    setSimPhase('idle');
    setSimProgress(0);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        focusCamera(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target);
      } else if (e.key === 'Escape') {
        setSelectedPartId(null);
        setShowPartListDrawer(false);
        setShowAccessibilityMenu(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusCamera]);

  const loadPracticeScenario = useCallback(
    (index: number) => {
      const sc = GTS254_PRACTICE_SCENARIOS[index];
      if (!sc) return;
      stopLiveMachineSimulation();
      setPracticeIndex(index);
      setPracticeFeedback(null);
      setMachineState({
        ...INITIAL_GTS254_STATE,
        ...sc.initialMachineState,
        powerOn: false,
      });
      focusCamera(CAMERA_PRESETS[0].position, CAMERA_PRESETS[0].target);
    },
    [focusCamera, stopLiveMachineSimulation]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    stopLiveMachineSimulation();
    setMode(nextMode);
    setDockCollapsed(false);
    persistProgress((p) => ({...p, lastMode: nextMode}));
    if (nextMode === 'practice') {
      loadPracticeScenario(practiceIndex);
    } else if (nextMode === 'learn') {
      const q = GTS254_PREDICT_QUESTIONS[predictIndex];
      const cp = BOSCH_GTS_254_CONTROL_POINTS.find((c) => c.id === q?.partId);
      if (cp) {
        setSelectedPartId(cp.id);
        focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
      }
    } else if (nextMode === 'exam') {
      const q = GTS254_MASTERY_QUESTIONS[examIndex];
      const cp = BOSCH_GTS_254_CONTROL_POINTS.find((c) => c.id === q?.focusPartId);
      if (cp) {
        focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
      }
    }
  };

  const handlePartSelected = useCallback(
    (partId: string | null) => {
      if (!partId) {
        setSelectedPartId(null);
        return;
      }

      soundEngine.playSelect();
      setSelectedPartId(partId);
      setShowTechDetails(false);

      const cp = BOSCH_GTS_254_CONTROL_POINTS.find((c) => c.id === partId);
      if (cp) {
        focusCamera(cp.cameraFocus.position, cp.cameraFocus.target);
        persistProgress((prev) => ({
          ...prev,
          inspectedPartIds: prev.inspectedPartIds.includes(partId)
            ? prev.inspectedPartIds
            : [...prev.inspectedPartIds, partId],
        }));
      }

      if (mode === 'discover') {
        const activeMission = GTS254_DISCOVERY_MISSIONS[discoveryIndex];
        if (activeMission) {
          if (partId === activeMission.targetPartId) {
            soundEngine.playSuccess();
            setDiscoveryFeedback({kind: 'ok', text: activeMission.successExplanation});
            persistProgress((prev) => ({
              ...prev,
              completedDiscoveryIds: prev.completedDiscoveryIds.includes(activeMission.id)
                ? prev.completedDiscoveryIds
                : [...prev.completedDiscoveryIds, activeMission.id],
            }));
          } else {
            soundEngine.playWarning();
            setDiscoveryFeedback({
              kind: 'hint',
              text: `Seçtiğin parça “${cp?.name ?? partId}”. İpucu: ${activeMission.hint}`,
            });
          }
        }
      }

      if (mode === 'practice') {
        const sc = GTS254_PRACTICE_SCENARIOS[practiceIndex];
        if (sc && sc.kind === 'fault_detection') {
          const result = sc.validate(machineState, partId);
          if (result.passed) {
            soundEngine.playSuccess();
            setPracticeFeedback({kind: 'ok', text: result.feedback});
            persistProgress((prev) => ({
              ...prev,
              completedPracticeIds: prev.completedPracticeIds.includes(sc.id)
                ? prev.completedPracticeIds
                : [...prev.completedPracticeIds, sc.id],
            }));
          } else {
            soundEngine.playWarning();
            setPracticeFeedback({kind: 'err', text: result.feedback});
          }
        }
      }
    },
    [discoveryIndex, focusCamera, machineState, mode, persistProgress, practiceIndex]
  );

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleFullscreen = () => {
    const el = studioRootRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Safe general simulation check (for free-mode "Örnek Kesim İzle")
  const handleRunSafePreview = () => {
    if (simPhase === 'spinup' || simPhase === 'operating' || simPhase === 'spindown') {
      stopLiveMachineSimulation();
      return;
    }
    if (machineState.guardRaisedDeg > 2) {
      soundEngine.playWarning();
      setSelectedPartId('blade-guard');
      setDiscoveryFeedback({
        kind: 'hint',
        text: 'Güvenlik kontrolü: Makineyi çalıştırmadan önce üst şeffaf bıçak koruyucuyu 0° konumuna kapat.',
      });
      return;
    }
    if (!machineState.fenceLocked) {
      soundEngine.playWarning();
      setSelectedPartId('rip-fence');
      setDiscoveryFeedback({
        kind: 'hint',
        text: 'Güvenlik kontrolü: Çalıştırmadan önce paralel dayama kilidini kapat.',
      });
      return;
    }
    triggerLiveMachineSimulation();
  };

  const maxFenceAllowed = Math.min(545, 280 + machineState.tableExtensionMm);
  const effectiveCutDepthMm = Math.round(
    machineState.bladeHeightMm * Math.cos((machineState.bladeTiltDeg * Math.PI) / 180)
  );
  const isSimRunning = simPhase === 'spinup' || simPhase === 'operating' || simPhase === 'spindown';

  const activeDiscovery = GTS254_DISCOVERY_MISSIONS[discoveryIndex];
  const activePredict = GTS254_PREDICT_QUESTIONS[predictIndex];
  const activePractice = GTS254_PRACTICE_SCENARIOS[practiceIndex];
  const activeExam = GTS254_MASTERY_QUESTIONS[examIndex];

  return (
    <div
      ref={studioRootRef}
      className="relative w-screen h-screen overflow-hidden bg-[#181917] text-[#F4F0E8] flex flex-col"
    >
      {/* ================================================================= */}
      {/* TOP BAR (Deep Peppercorn Charcoal)                                */}
      {/* ================================================================= */}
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
            title={dockCollapsed ? 'Sağ eğitim panelini aç' : 'Sağ eğitim panelini gizle'}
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
              style={{backgroundColor: '#005691'}}
              aria-hidden="true"
            />
            <h1 className="font-editorial text-lg font-medium tracking-tight text-[#F4F0E8] truncate">
              Bosch GTS 254
            </h1>
            <span className="hidden md:inline text-xs text-[#F4F0E8]/55 whitespace-nowrap">
              · Tezgâh Testeresi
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
            title={muted ? 'Sesi aç' : 'Sesi kapat'}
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
            title="Görünüm ve erişilebilirlik ayarları"
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="p-2 rounded-md border border-[#F4F0E8]/18 text-[#F4F0E8]/90 hover:border-[#D69A4A] transition-colors"
            aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
            title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ================================================================= */}
      {/* SPLIT STUDIO: WIDE LEFT PEPPERCORN 3D STAGE + RIGHT CONTROLS PANEL*/}
      {/* ================================================================= */}
      <div className="flex-1 min-h-0 flex flex-col-reverse md:flex-row-reverse overflow-hidden bg-[#181917]">
        {/* --------------------------------------------------------------- */}
        {/* RIGHT SIDEBAR: LEARNING & CONTROLS PANEL (Warm Ivory Surface)   */}
        {/* --------------------------------------------------------------- */}
        {!dockCollapsed && (
          <aside
            aria-label="Eğitim ve kontrol paneli"
            className="hc-surface w-full h-[46vh] md:h-full md:w-[372px] lg:w-[400px] xl:w-[424px] shrink-0 bg-[#FAF8F3] text-[#222321] border-t md:border-t-0 md:border-l border-[#222321]/14 flex flex-col z-20"
          >
            {/* 4 Clean Mode Tabs */}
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

            {/* Scrollable Panel Workspace */}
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

              {/* ========================================================= */}
              {/* TAB 1: KEŞFET (Discovery Mission + Docked Part Inspector) */}
              {/* ========================================================= */}
              {mode === 'discover' && activeDiscovery && (
                <div className="space-y-5">
                  {/* Discovery Mission Card */}
                  <div className="bg-[#F4F0E8] border border-[#222321]/10 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-[#6B6D67]">
                        <span className="font-semibold text-[#79543B]">
                          Keşif Görevi {discoveryIndex + 1} / {GTS254_DISCOVERY_MISSIONS.length}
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
                          disabled={discoveryIndex === GTS254_DISCOVERY_MISSIONS.length - 1}
                          onClick={() => {
                            setDiscoveryIndex((i) =>
                              Math.min(GTS254_DISCOVERY_MISSIONS.length - 1, i + 1)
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

                  {/* Docked Selected Part Inspector (No Floating Overlap Over 3D!) */}
                  {selectedPart ? (
                    <section
                      aria-label={`Seçili parça: ${selectedPart.name}`}
                      className="border border-[#222321]/14 bg-[#FFFFFF] rounded-lg p-4 space-y-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs text-[#79543B] font-medium">
                            {selectedPart.manualPage}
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
                        {(selectedPart.id === 'saw-blade' ||
                          selectedPart.id === 'height-handwheel') && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>Bıçak Yüksekliği</span>
                              <span className="font-mono tabular-nums text-[#79543B]">
                                {machineState.bladeHeightMm} mm
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={80}
                              value={machineState.bladeHeightMm}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  bladeHeightMm: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer"
                              aria-label="Bıçak yüksekliği milimetre"
                            />
                          </div>
                        )}

                        {(selectedPart.id === 'bevel-lock' || selectedPart.id === 'saw-blade') && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>Eğim Açısı</span>
                              <span className="font-mono tabular-nums text-[#79543B]">
                                {machineState.bladeTiltDeg}° (Kesim: {effectiveCutDepthMm} mm)
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={45}
                              value={machineState.bladeTiltDeg}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  bladeTiltDeg: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer"
                              aria-label="Bıçak eğim açısı derece"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'rip-fence' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-[#30312E]">
                                Dayama Mesafesi:{' '}
                                <strong className="font-mono text-[#79543B]">
                                  {Math.min(machineState.fencePositionMm, maxFenceAllowed)} mm
                                </strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextLock = !machineState.fenceLocked;
                                  soundEngine.playLatch(nextLock);
                                  setMachineState((s) => ({...s, fenceLocked: nextLock}));
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border ${
                                  machineState.fenceLocked
                                    ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                                    : 'bg-[#EBE5D8] text-[#222321] border-[#D69A4A]'
                                }`}
                              >
                                {machineState.fenceLocked ? (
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
                              min={20}
                              max={maxFenceAllowed}
                              disabled={machineState.fenceLocked}
                              value={Math.min(machineState.fencePositionMm, maxFenceAllowed)}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  fencePositionMm: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer disabled:opacity-40"
                              aria-label="Paralel dayama konumu"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'table-extension' && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>Sağ Tabla Uzatması</span>
                              <span className="font-mono tabular-nums text-[#79543B]">
                                +{machineState.tableExtensionMm} mm
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={265}
                              value={machineState.tableExtensionMm}
                              onChange={(e) =>
                                setMachineState((s) => ({
                                  ...s,
                                  tableExtensionMm: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-[#D69A4A] cursor-pointer"
                              aria-label="Sağ tabla uzatması"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'blade-guard' && (
                          <div>
                            <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1.5">
                              <span>Koruyucu Kaldırma Açısı</span>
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
                              aria-label="Koruyucu kaldırma açısı"
                            />
                          </div>
                        )}

                        {selectedPart.id === 'miter-gauge' && (
                          <div className="space-y-2.5">
                            <div>
                              <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1">
                                <span>Gönye Açısı</span>
                                <span className="font-mono tabular-nums text-[#79543B]">
                                  {machineState.miterAngleDeg}°
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-60}
                                max={60}
                                value={machineState.miterAngleDeg}
                                onChange={(e) =>
                                  setMachineState((s) => ({
                                    ...s,
                                    miterAngleDeg: Number(e.target.value),
                                  }))
                                }
                                className="w-full accent-[#D69A4A] cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-xs font-medium text-[#30312E] mb-1">
                                <span>Kanal İlerleme</span>
                                <span className="font-mono tabular-nums text-[#79543B]">
                                  {machineState.miterSlideMm} mm
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-120}
                                max={120}
                                value={machineState.miterSlideMm}
                                onChange={(e) =>
                                  setMachineState((s) => ({
                                    ...s,
                                    miterSlideMm: Number(e.target.value),
                                  }))
                                }
                                className="w-full accent-[#D69A4A] cursor-pointer"
                              />
                            </div>
                          </div>
                        )}

                        {selectedPart.id === 'push-stick' && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playLatch(!machineState.pushStickDocked);
                              setMachineState((s) => ({
                                ...s,
                                pushStickDocked: !s.pushStickDocked,
                              }));
                            }}
                            className="w-full py-2.5 px-3.5 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-medium hover:bg-[#30312E]"
                          >
                            {machineState.pushStickDocked
                              ? 'Tabla Üzerinde Kullanım Konumunu Göster'
                              : 'Yan Yuvasına Geri Yerleştir'}
                          </button>
                        )}

                        {selectedPart.id === 'safety-switch' && (
                          <button
                            type="button"
                            onClick={handleRunSafePreview}
                            className="w-full py-2.5 px-3.5 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-medium hover:bg-[#30312E] inline-flex items-center justify-center gap-2"
                          >
                            <Play className="w-3.5 h-3.5 text-[#D69A4A]" />
                            <span>Güvenli Kesim Animasyonunu Test Et</span>
                          </button>
                        )}

                        {selectedPart.dependencies.length > 0 && (
                          <div className="pt-1 text-xs text-[#595B55]">
                            <span>İlişkili parçalar: </span>
                            {selectedPart.dependencies.map((depId, i) => {
                              const dep = BOSCH_GTS_254_CONTROL_POINTS.find((c) => c.id === depId);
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
                          {progress.inspectedPartIds.length} / 12 incelendi
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {BOSCH_GTS_254_CONTROL_POINTS.map((cp, idx) => {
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
                                {cp.name.split('(')[0].trim()}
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

              {/* ========================================================= */}
              {/* TAB 2: ÖĞREN (Mechanical Prediction Questions)            */}
              {/* ========================================================= */}
              {mode === 'learn' && activePredict && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#79543B]">
                      Mekanik Soru {predictIndex + 1} / {GTS254_PREDICT_QUESTIONS.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={predictIndex === 0}
                        onClick={() => {
                          const next = Math.max(0, predictIndex - 1);
                          setPredictIndex(next);
                          setPredictFeedback(null);
                          const cp = BOSCH_GTS_254_CONTROL_POINTS.find(
                            (c) => c.id === GTS254_PREDICT_QUESTIONS[next].partId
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
                        disabled={predictIndex === GTS254_PREDICT_QUESTIONS.length - 1}
                        onClick={() => {
                          const next = Math.min(
                            GTS254_PREDICT_QUESTIONS.length - 1,
                            predictIndex + 1
                          );
                          setPredictIndex(next);
                          setPredictFeedback(null);
                          const cp = BOSCH_GTS_254_CONTROL_POINTS.find(
                            (c) => c.id === GTS254_PREDICT_QUESTIONS[next].partId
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
                            setMachineState((s) => ({
                              ...s,
                              bladeHeightMm: activePredict.demoAction.bladeHeight ?? s.bladeHeightMm,
                              bladeTiltDeg: activePredict.demoAction.bladeTilt ?? s.bladeTiltDeg,
                              fencePositionMm:
                                activePredict.demoAction.fencePosition ?? s.fencePositionMm,
                              fenceLocked: activePredict.demoAction.fenceLocked ?? s.fenceLocked,
                              tableExtensionMm:
                                activePredict.demoAction.tableExtension ?? s.tableExtensionMm,
                              guardRaisedDeg:
                                activePredict.demoAction.guardRaised ?? s.guardRaisedDeg,
                              miterAngleDeg: activePredict.demoAction.miterAngle ?? s.miterAngleDeg,
                              miterSlideMm: activePredict.demoAction.miterSlide ?? s.miterSlideMm,
                            }));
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

              {/* ========================================================= */}
              {/* TAB 3: DENE — INTERACTIVE SETUP + LIVE MACHINE ANIMATION! */}
              {/* ========================================================= */}
              {mode === 'practice' && activePractice && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#6B6D67]">
                      <span className="font-semibold text-[#79543B]">
                        {activePractice.kind === 'simulation' ? 'Sanal Uygulama' : 'Hata Tespiti'}{' '}
                        {practiceIndex + 1} / {GTS254_PRACTICE_SCENARIOS.length}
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
                        disabled={practiceIndex === GTS254_PRACTICE_SCENARIOS.length - 1}
                        onClick={() =>
                          loadPracticeScenario(
                            Math.min(GTS254_PRACTICE_SCENARIOS.length - 1, practiceIndex + 1)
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
                  </div>

                  {/* Full-Width Single-Column Sliders for Effortless Millimeter Precision */}
                  {activePractice.kind === 'simulation' ? (
                    <div className="space-y-4 bg-[#F4F0E8] border border-[#222321]/10 rounded-lg p-4">
                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">Bıçak Yüksekliği</span>
                          <span className="font-semibold font-mono tabular-nums text-[#222321]">
                            {machineState.bladeHeightMm} mm
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={80}
                          value={machineState.bladeHeightMm}
                          onChange={(e) =>
                            setMachineState((s) => ({...s, bladeHeightMm: Number(e.target.value)}))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">Eğim Açısı</span>
                          <span className="font-semibold font-mono tabular-nums text-[#222321]">
                            {machineState.bladeTiltDeg}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={45}
                          value={machineState.bladeTiltDeg}
                          onChange={(e) =>
                            setMachineState((s) => ({...s, bladeTiltDeg: Number(e.target.value)}))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">Üst Bıçak Koruyucu</span>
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
                            setMachineState((s) => ({...s, guardRaisedDeg: Number(e.target.value)}))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <label className="block space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">Sağ Tabla Uzatma</span>
                          <span className="font-semibold font-mono tabular-nums text-[#222321]">
                            +{machineState.tableExtensionMm} mm
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={265}
                          value={machineState.tableExtensionMm}
                          onChange={(e) =>
                            setMachineState((s) => ({
                              ...s,
                              tableExtensionMm: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#D69A4A] cursor-pointer"
                        />
                      </label>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#3F413C]">
                            Paralel Dayama{' '}
                            <strong className="font-mono text-[#222321] ml-1">
                              {Math.min(machineState.fencePositionMm, maxFenceAllowed)} mm
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nl = !machineState.fenceLocked;
                              soundEngine.playLatch(nl);
                              setMachineState((s) => ({...s, fenceLocked: nl}));
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold border ${
                              machineState.fenceLocked
                                ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                                : 'bg-[#FFFFFF] text-[#79543B] border-[#D69A4A]'
                            }`}
                          >
                            {machineState.fenceLocked ? (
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
                          min={20}
                          max={maxFenceAllowed}
                          disabled={machineState.fenceLocked}
                          value={Math.min(machineState.fencePositionMm, maxFenceAllowed)}
                          onChange={(e) =>
                            setMachineState((s) => ({...s, fencePositionMm: Number(e.target.value)}))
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

              {/* ========================================================= */}
              {/* TAB 4: SINAV (Mastery & Safety Exam)                      */}
              {/* ========================================================= */}
              {mode === 'exam' && activeExam && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#79543B]">
                      Sınav Sorusu {examIndex + 1} / {GTS254_MASTERY_QUESTIONS.length}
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
                        disabled={examIndex === GTS254_MASTERY_QUESTIONS.length - 1}
                        onClick={() => {
                          setExamIndex((i) =>
                            Math.min(GTS254_MASTERY_QUESTIONS.length - 1, i + 1)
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

                  {/* Clean Score Summary Grid */}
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

        {/* --------------------------------------------------------------- */}
        {/* RIGHT WIDE 3D STAGE (Unobstructed Dark Peppercorn Atmosphere)   */}
        {/* --------------------------------------------------------------- */}
        <div className="relative flex-1 min-h-0 w-full bg-[#181917]">
          <BoschGts254Viewport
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

          {/* Top-Left Quiet Telemetry + Quick Re-Open Handle When Collapsed */}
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
                    Güç kapalı · Kesim {effectiveCutDepthMm} mm · Eğim {machineState.bladeTiltDeg}°
                    · Dayama {Math.min(machineState.fencePositionMm, maxFenceAllowed)} mm
                  </span>
                )}
              </div>
              {calibratingPartId && (
                <div className="pointer-events-auto flex items-center gap-2 text-xs font-semibold bg-[#D69A4A] text-[#222321] px-3 py-1.5 rounded-md shadow-lg">
                  <span>
                    Pin Kalibrasyonu: Model üzerinde &ldquo;
                    {BOSCH_GTS_254_CONTROL_POINTS.find((c) => c.id === calibratingPartId)?.name}
                    &rdquo; noktasına tıklayın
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

          {/* Slim Floating Camera & Action Bar Hugging Bottom of Right 3D Stage */}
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
                  setMachineState(INITIAL_GTS254_STATE);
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
                href="./kilavuzlar/sabit-makineler/tezgah-testeresi/bosch-gts-254.html"
                className="block text-center py-2 rounded-md bg-[#EBE5D8] text-[#222321] text-xs font-medium hover:bg-[#D8BE98]/60"
              >
                Bağımsız HTML Sayfasını Aç
              </a>
            </div>
          )}

          {/* Accessible 12-Part Index Drawer */}
          {showPartListDrawer && (
            <aside
              aria-label="Bosch GTS 254 parça listesi"
              className="absolute top-4 right-4 bottom-20 z-30 w-80 max-w-[90vw] bg-[#FAF8F3] text-[#222321] border border-[#222321]/16 rounded-lg shadow-xl flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-[#222321]/12 flex items-center justify-between">
                <div>
                  <h2 className="font-editorial text-base text-[#222321]">Cihaz Parçaları</h2>
                  <p className="text-xs text-[#595B55]">
                    {progress.inspectedPartIds.length} / 12 parça incelendi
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
                {BOSCH_GTS_254_CONTROL_POINTS.map((cp, idx) => {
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
                          {cp.name.split('(')[0].trim()}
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
        product={boschProduct}
        controlPoints={BOSCH_GTS_254_CONTROL_POINTS.map((cp) => ({
          id: cp.id,
          name: cp.name.split('(')[0].trim(),
        }))}
        activeGlbSource={activeGlbSource}
        calibratingPartId={calibratingPartId}
        onStartCalibration={(partId) => setCalibratingPartId(partId)}
        onGlbChanged={() => setGlbReloadNonce((n) => n + 1)}
      />
    </div>
  );
}
