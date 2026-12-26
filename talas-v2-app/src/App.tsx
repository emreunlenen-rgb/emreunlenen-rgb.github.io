import {lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Award,
  Compass,
  HelpCircle,
  Search,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import {
  ALL_OPERATIONS,
  ALL_PRODUCTS,
  ALL_TYPES,
  CATALOG_CATEGORIES,
  getCategoryBySlug,
  getProductBySlug,
  type CategoryEntry,
  type LearningLevel,
  type ProductEntry,
} from './data/catalog';
import {GLOSSARY_TERMS} from './data/glossaryTerms';
import {
  computeToolScore,
  getToolProgress,
  progressStorage,
} from './engine/progressStore';
import {
  USTALIK_UPDATED_EVENT,
  computeTotalUstalikTp,
  loadUstalikState,
  type UstalikState,
} from './engine/ustalikStore';
import {
  FURNITURE_CATALOG,
  type LumberPartInput,
  type WoodSpeciesId,
} from './data/furnitureCatalog';
import {
  AccessibilityPanel,
  AccessibilityRuntime,
  countActiveA11yFeatures,
  loadA11ySettings,
  type AccessibilitySettings,
} from './components/AccessibilityPanel';
import {AiRoomDesignerView} from './components/AiRoomDesignerView';
import {AtolyeHubView} from './components/AtolyeHubView';
import {BoschGts254Studio} from './components/BoschGts254Studio';
import {CategoryBlueprintVisual} from './components/CategoryBlueprintVisual';
const AssemblyInstructionStudio = lazy(() =>
  import('./components/assembly/AssemblyInstructionStudio').then((m) => ({
    default: m.AssemblyInstructionStudio,
  }))
);
import {FurnitureLibraryView} from './components/FurnitureLibraryView';
import {GlossaryView} from './components/GlossaryView';
import {LandingPageView} from './components/LandingPageView';
import {SiteAcilisHero} from './components/SiteAcilisHero';
import {OgrenMasteryView} from './components/OgrenMasteryView';
import {ProductThumbnail} from './components/ProductThumbnail';
import {UniversalDeviceStudio} from './components/UniversalDeviceStudio';
import {DigitalTutorWidget} from './components/DigitalTutorWidget';
import {EquipmentOnboardingModal} from './components/EquipmentOnboardingModal';
import {useModalA11y} from './hooks/useModalA11y';
import {
  USER_EQUIPMENT_UPDATED_EVENT,
  isEquipmentOnboarded,
  loadUserEquipmentIds,
} from './data/userEquipment';
import {
  EXPERIENCE_MODES,
  getExperienceMeta,
  loadExperienceMode,
  saveExperienceMode,
  type ExperienceMode,
} from './engine/experienceStore';
import {
  signInGoogleAndSync,
  signOutGoogle,
  subscribeAuthState,
  type CloudUserInfo,
} from './engine/cloudAuth';

function toRelativeAsset(assetPath: string): string {
  return assetPath.startsWith('/') ? `.${assetPath}` : assetPath;
}

type ActiveRoute =
  | {view: 'landing'}
  | {view: 'home'}
  | {view: 'ogren'}
  | {view: 'mobilya'; customDesignId?: string | null}
  | {view: 'montaj'; furnitureId: string}
  | {view: 'tasarla'}
  | {view: 'sozluk'}
  | {view: 'atolye'; tab?: 'maliyet' | 'pafta' | 'defter'; modelId?: string | null}
  | {view: 'category'; categorySlug: string}
  | {view: 'product'; productSlug: string};

function readInitialRoute(): ActiveRoute {
  if (typeof window === 'undefined') return {view: 'home'};
  const pathTail = window.location.pathname.split('/').filter(Boolean).pop()?.toLocaleLowerCase('tr-TR');
  if (pathTail === 'terimler') return {view: 'sozluk'};
  const params = new URLSearchParams(window.location.search);
  const productParam = params.get('product');
  if (productParam && getProductBySlug(productParam)) {
    return {view: 'product', productSlug: productParam};
  }
  const catParam = params.get('category');
  if (catParam && getCategoryBySlug(catParam)) {
    return {view: 'category', categorySlug: catParam};
  }
  const section = params.get('bolum');
  if (section === 'ogren') return {view: 'ogren'};
  if (section === 'mobilya') return {view: 'mobilya'};
  if (section === 'montaj') {
    const fid = params.get('model') || params.get('id') || 'kuzey_masa';
    return {view: 'montaj', furnitureId: fid};
  }
  if (section === 'tasarla') return {view: 'tasarla'};
  if (section === 'sozluk') return {view: 'sozluk'};
  if (section === 'cihazlar' || section === 'kilavuzlar') return {view: 'home'};
  if (section === 'atolye') return {view: 'atolye', tab: 'maliyet'};
  if (section === 'defter') return {view: 'atolye', tab: 'defter'};
  return {view: 'landing'};
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(readInitialRoute);
  const [a11y, setA11y] = useState<AccessibilitySettings>(() => loadA11ySettings());
  const [a11yOpen, setA11yOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [equipmentModalOpen, setEquipmentModalOpen] = useState(false);
  const [equipmentFirstTime, setEquipmentFirstTime] = useState(() => !isEquipmentOnboarded());
  const [ownedEquipmentCount, setOwnedEquipmentCount] = useState(() => loadUserEquipmentIds().length);
  const [ustalik, setUstalik] = useState<UstalikState>(() => loadUstalikState());
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>(() => loadExperienceMode());
  const [cloudUser, setCloudUser] = useState<CloudUserInfo | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [activeResultIdx, setActiveResultIdx] = useState(-1);
  const [glossaryInitialQuery, setGlossaryInitialQuery] = useState('');
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const [customPlan, setCustomPlan] = useState<{parts: LumberPartInput[]; woodId: WoodSpeciesId} | null>(null);

  const closeHelp = useCallback(() => setHelpOpen(false), []);
  const helpModalRef = useModalA11y(helpOpen, closeHelp);

  const handleSelectExperience = (mode: ExperienceMode) => {
    setExperienceMode(mode);
    saveExperienceMode(mode);
  };

  useEffect(() => {
    return subscribeAuthState((u) => setCloudUser(u));
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(readInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!globalSearchOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setGlobalSearchOpen(false);
        setActiveResultIdx(-1);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [globalSearchOpen]);

  useEffect(() => {
    const syncEq = () => setOwnedEquipmentCount(loadUserEquipmentIds().length);
    window.addEventListener(USER_EQUIPMENT_UPDATED_EVENT, syncEq);
    return () => window.removeEventListener(USER_EQUIPMENT_UPDATED_EVENT, syncEq);
  }, []);

  const handleGoogleAuth = async () => {
    setAuthBusy(true);
    setAuthNotice(null);
    const res = await signInGoogleAndSync();
    setAuthBusy(false);
    setAuthNotice(res.message);
    const syncedCount = loadUserEquipmentIds().length;
    setOwnedEquipmentCount(syncedCount);
    if (res.ok && syncedCount === 0) {
      setEquipmentFirstTime(true);
      setEquipmentModalOpen(true);
    }
  };

  // Search & filter state for 3B Kılavuzlar
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedOperation, setSelectedOperation] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Listen for live TP / Ustalık updates
  useEffect(() => {
    const sync = () => setUstalik(loadUstalikState());
    window.addEventListener(USTALIK_UPDATED_EVENT, sync);
    return () => window.removeEventListener(USTALIK_UPDATED_EVENT, sync);
  }, []);

  const cycleFontScale = () => {
    setA11y((prev) => ({
      ...prev,
      fontScale: prev.fontScale === 'normal' ? 'large' : prev.fontScale === 'large' ? 'xlarge' : 'normal',
    }));
  };
  const toggleHighContrast = () => {
    setA11y((prev) => ({...prev, highContrast: !prev.highContrast}));
  };
  const activeA11yCount = countActiveA11yFeatures(a11y);

  const tpSummary = useMemo(() => computeTotalUstalikTp(ustalik), [ustalik, route]);

  // Resume state from localStorage (supports all 108 devices)
  const lastVisitedSlug = useMemo(() => progressStorage.getLastVisitedSlug(), [route]);
  const lastVisitedProduct = useMemo(
    () => (lastVisitedSlug ? getProductBySlug(lastVisitedSlug) : undefined),
    [lastVisitedSlug]
  );
  const resumeProduct = useMemo(
    () => lastVisitedProduct ?? getProductBySlug('bosch-gts-254')!,
    [lastVisitedProduct]
  );
  const resumeTotalParts = resumeProduct.slug === 'bosch-gts-254' ? 12 : 8;
  const resumeProgress = useMemo(() => getToolProgress(resumeProduct.slug), [resumeProduct.slug, route]);
  const resumeScore = useMemo(
    () => computeToolScore(resumeProgress, resumeTotalParts),
    [resumeProgress, resumeTotalParts]
  );

  const navigate = (next: ActiveRoute) => {
    setRoute(next);
    window.scrollTo({top: 0, behavior: 'auto'});
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('product');
      url.searchParams.delete('category');
      url.searchParams.delete('bolum');
      url.searchParams.delete('model');
      if (next.view === 'product') url.searchParams.set('product', next.productSlug);
      if (next.view === 'category') url.searchParams.set('category', next.categorySlug);
      if (next.view === 'ogren') url.searchParams.set('bolum', 'ogren');
      if (next.view === 'mobilya') url.searchParams.set('bolum', 'mobilya');
      if (next.view === 'montaj') {
        url.searchParams.set('bolum', 'montaj');
        url.searchParams.set('model', next.furnitureId);
      }
      if (next.view === 'tasarla') url.searchParams.set('bolum', 'tasarla');
      if (next.view === 'sozluk') url.searchParams.set('bolum', 'sozluk');
      if (next.view === 'atolye') {
        url.searchParams.set('bolum', next.tab === 'defter' ? 'defter' : 'atolye');
      }
      window.history.pushState({}, '', url.toString());
    } catch {
      // Ignore history errors in restricted iframes
    }
  };

  const allBrands = useMemo(
    () => Array.from(new Set(ALL_PRODUCTS.map((p) => p.brand))).sort((a, b) => a.localeCompare(b, 'tr')),
    []
  );

  const hasActiveSearch =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'all' ||
    selectedBrand !== 'all' ||
    selectedLevel !== 'all' ||
    selectedOperation !== 'all';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return ALL_PRODUCTS.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (selectedLevel !== 'all' && p.learningLevel !== (selectedLevel as LearningLevel)) return false;
      if (selectedOperation !== 'all' && !p.operations.includes(selectedOperation)) return false;
      if (!q) return true;
      const haystack = [
        p.brand,
        p.model,
        p.fullName,
        p.typeName,
        p.categoryName,
        p.learningLevel,
        ...p.operations,
      ]
        .join(' ')
        .toLocaleLowerCase('tr');
      return haystack.includes(q);
    });
  }, [searchQuery, selectedCategory, selectedBrand, selectedLevel, selectedOperation]);

  // Global instant search results across 108 devices + furniture models + full glossary
  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLocaleLowerCase('tr-TR');
    if (q.length < 2) return [];
    const out: Array<{kind: string; title: string; sub: string; onClick: () => void}> = [];
    for (const p of ALL_PRODUCTS) {
      if (
        p.fullName.toLocaleLowerCase('tr-TR').includes(q) ||
        p.typeName.toLocaleLowerCase('tr-TR').includes(q)
      ) {
        out.push({
          kind: '3B Cihaz',
          title: p.fullName,
          sub: p.typeName,
          onClick: () => {
            setGlobalQuery('');
            setGlobalSearchOpen(false);
            setMobileSearchOpen(false);
            navigate({view: 'product', productSlug: p.slug});
          },
        });
        if (out.length >= 5) break;
      }
    }
    for (const f of FURNITURE_CATALOG) {
      if (f.name.toLocaleLowerCase('tr-TR').includes(q) || f.wood.toLocaleLowerCase('tr-TR').includes(q)) {
        out.push({
          kind: 'Mobilya',
          title: f.name,
          sub: `${f.dims.w}×${f.dims.d}×${f.dims.h} mm`,
          onClick: () => {
            setGlobalQuery('');
            setGlobalSearchOpen(false);
            setMobileSearchOpen(false);
            navigate({view: 'mobilya'});
          },
        });
        if (out.length >= 8) break;
      }
    }
    for (const g of GLOSSARY_TERMS) {
      if (
        g.term.toLocaleLowerCase('tr-TR').includes(q) ||
        (g.english && g.english.toLowerCase().includes(q)) ||
        g.short.toLocaleLowerCase('tr-TR').includes(q)
      ) {
        out.push({
          kind: 'Sözlük',
          title: g.term,
          sub: g.category,
          onClick: () => {
            const qCopy = g.term.split('(')[0].trim();
            setGlobalQuery('');
            setGlobalSearchOpen(false);
            setMobileSearchOpen(false);
            setGlossaryInitialQuery(qCopy);
            navigate({view: 'sozluk'});
          },
        });
        if (out.length >= 11) break;
      }
    }
    return out;
  }, [globalQuery]);

  const sharedOverlays = (
    <>
      <AccessibilityRuntime settings={a11y} />
      <AccessibilityPanel
        open={a11yOpen}
        settings={a11y}
        onChange={setA11y}
        onClose={() => setA11yOpen(false)}
      />
      <EquipmentOnboardingModal
        open={equipmentModalOpen}
        isFirstTime={equipmentFirstTime}
        onClose={() => setEquipmentModalOpen(false)}
      />
      <DigitalTutorWidget
        experienceMode={experienceMode}
        placement={route.view === 'mobilya' ? 'left' : 'right'}
        onOpenEquipment={() => {
          setEquipmentFirstTime(false);
          setEquipmentModalOpen(true);
        }}
        activeContextLabel={
          route.view === 'home' || route.view === 'product' || route.view === 'category'
            ? 'Makine ve Alet Rehberi'
            : route.view === 'ogren'
              ? 'Öğren'
              : route.view === 'mobilya'
                ? 'Mobilya Kütüphanesi'
                : 'Atölye'
        }
      />
    </>
  );

  // =========================================================================
  // FULL-SCREEN 3D INTERACTIVE MACHINE STUDIOS (BOSCH GTS 254 + 107 DEVICES)
  // =========================================================================
  if (route.view === 'product') {
    if (route.productSlug === 'bosch-gts-254') {
      return (
        <>
          <div className="talas-color-filter-target">
            <BoschGts254Studio
              onBack={() => navigate({view: 'home'})}
              highContrast={a11y.highContrast}
              onToggleHighContrast={toggleHighContrast}
              fontScale={a11y.fontScale}
              onCycleFontScale={cycleFontScale}
            />
          </div>
          {sharedOverlays}
        </>
      );
    }
    const product = getProductBySlug(route.productSlug);
    if (product) {
      return (
        <>
          <div className="talas-color-filter-target">
            <UniversalDeviceStudio
              product={product}
              onBack={() => navigate({view: 'category', categorySlug: product.categorySlug})}
              highContrast={a11y.highContrast}
              onToggleHighContrast={toggleHighContrast}
              fontScale={a11y.fontScale}
              onCycleFontScale={cycleFontScale}
            />
          </div>
          {sharedOverlays}
        </>
      );
    }
  }

  // =========================================================================
  // CATEGORY DETAIL VIEW (WITHIN 3B KILAVUZLAR)
  // =========================================================================
  if (route.view === 'category') {
    const category = getCategoryBySlug(route.categorySlug);
    if (category) {
      return (
        <>
          <div className="talas-color-filter-target">
            <CategoryDetailView
              category={category}
              onBack={() => navigate({view: 'home'})}
              onOpenProduct={(slug) => navigate({view: 'product', productSlug: slug})}
            />
          </div>
          {sharedOverlays}
        </>
      );
    }
  }

  // =========================================================================
  // UNIFIED TALAŞ v2 SHELL (Two-Tier Centered Brand Header · Bright Full-Width)
  // =========================================================================
  const navItems: Array<{id: 'landing' | 'ogren' | 'mobilya' | 'tasarla' | 'atolye' | 'sozluk'; label: string}> = [
    {id: 'landing', label: 'Ana Sayfa'},
    {id: 'ogren', label: 'Öğren'},
    {id: 'mobilya', label: 'Mobilya'},
    {id: 'tasarla', label: 'Fotoğraftan Tasarla'},
    {id: 'atolye', label: 'Atölye'},
    {id: 'sozluk', label: 'Terimler Sözlüğü'},
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1E201D] flex flex-col">
      <a href="#ust" className="skip-link">
        İçeriğe atla
      </a>
      <div className="talas-color-filter-target flex-1 flex flex-col">
      {/* Row 1 + Row 2: Two-Tier Centered-Brand Editorial Header (inspired by intaslar.com) */}
      <header className="hc-surface sticky top-0 z-30 bg-white/95 border-b border-[#222321]/10 backdrop-blur-sm">
        {/* Top Row: Left AUX · CENTERED TALAŞ BRAND · Right Account & TP */}
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 h-16 sm:h-[74px] grid grid-cols-3 items-center gap-2">
          {/* Left: Accessibility Panel + Help + Ekipmanlarım */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setA11yOpen(true)}
              title="Erişilebilirlik Merkezi (Renk körlüğü, disleksi, yüksek kontrast)"
              aria-label="Erişilebilirlik Merkezi"
              className={`inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                activeA11yCount > 0
                  ? 'bg-[#1C2A24] text-white border-[#1C2A24]'
                  : 'border-[#222321]/14 bg-white text-[#1E201D] hover:border-[#D69A4A]'
              }`}
            >
              <Accessibility className={`w-4 h-4 ${activeA11yCount > 0 ? 'text-[#E5B869]' : 'text-[#1C2A24]'}`} />
              <span className="hidden md:inline">Erişilebilirlik</span>
              {activeA11yCount > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-[#E5B869] text-[#141D18] font-bold">
                  {activeA11yCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              title="Yardım ve kısayollar"
              aria-label="Yardım ve kısayollar"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#222321]/14 text-[#30312E] hover:border-[#D69A4A] cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEquipmentFirstTime(false);
                setEquipmentModalOpen(true);
              }}
              title="Sahip olduğum ekipmanları düzenle"
              aria-label="Ekipmanlarım"
              className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-[#222321]/14 bg-[#FAF8F3] text-xs font-semibold text-[#1C2A24] hover:border-[#D69A4A] cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5 text-[#79543B]" />
              <span className="hidden sm:inline">Ekipmanlarım</span>
              {ownedEquipmentCount > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-[#1C2A24] text-[#F3D89E]">
                  {ownedEquipmentCount}
                </span>
              )}
            </button>
          </div>

          {/* Center: Prominent Centered TALAŞ Logo */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => navigate({view: 'landing'})}
              aria-label="TALAŞ Ana Sayfa"
              className="inline-flex items-center justify-center cursor-pointer"
            >
              <span className="inline-flex items-center justify-center bg-[#161616] rounded-lg px-4 py-1.5 overflow-hidden h-11 sm:h-12 shadow-xs">
                <img
                  src="./varliklar/TALAS_Logo.png"
                  alt="TALAŞ"
                  className="h-12 sm:h-[58px] w-auto object-cover"
                />
              </span>
            </button>
          </div>

          {/* Right: Global Search + Google Sign-In & Ustalık TP */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Sitede ara"
              aria-expanded={mobileSearchOpen}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#222321]/14 text-[#30312E] hover:border-[#D69A4A] cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <div ref={searchContainerRef} className="relative hidden lg:block w-56 xl:w-64">
              <Search className="w-4 h-4 text-[#595B55] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                role="combobox"
                aria-expanded={globalSearchOpen && globalResults.length > 0}
                aria-controls="global-search-listbox"
                value={globalQuery}
                onFocus={() => setGlobalSearchOpen(true)}
                onChange={(e) => {
                  setGlobalQuery(e.target.value);
                  setGlobalSearchOpen(true);
                  setActiveResultIdx(-1);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setGlobalSearchOpen(false);
                    setActiveResultIdx(-1);
                  } else if (e.key === 'ArrowDown' && globalResults.length > 0) {
                    e.preventDefault();
                    setActiveResultIdx((i) => (i + 1) % globalResults.length);
                  } else if (e.key === 'ArrowUp' && globalResults.length > 0) {
                    e.preventDefault();
                    setActiveResultIdx((i) => (i <= 0 ? globalResults.length - 1 : i - 1));
                  } else if (e.key === 'Enter' && activeResultIdx >= 0 && globalResults[activeResultIdx]) {
                    e.preventDefault();
                    globalResults[activeResultIdx].onClick();
                  }
                }}
                placeholder="Ne aramıştınız? (kerf, raf, testere…)"
                aria-label="Sitede ara"
                className="w-full pl-9 pr-3 py-1.5 rounded-full bg-[#F4F3EF] border border-[#222321]/12 text-xs text-[#1E201D] placeholder:text-[#595B55] focus:outline-none focus:bg-white focus:border-[#D69A4A]"
              />
              {globalSearchOpen && globalResults.length > 0 && (
                <div
                  id="global-search-listbox"
                  role="listbox"
                  className="absolute right-0 mt-2 w-80 bg-white border border-[#222321]/14 rounded-xl shadow-xl z-50 overflow-hidden divide-y divide-[#222321]/8"
                >
                  {globalResults.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      role="option"
                      aria-selected={i === activeResultIdx}
                      onClick={r.onClick}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer ${
                        i === activeResultIdx ? 'bg-[#F4F0E8]' : 'hover:bg-[#F8F7F4]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#1E201D] truncate">{r.title}</div>
                        <div className="text-[11px] text-[#595B55] truncate">{r.sub}</div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F0E8] text-[#79543B] shrink-0">
                        {r.kind}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {cloudUser ? (
              <button
                type="button"
                onClick={() => {
                  void signOutGoogle();
                  setAuthNotice('Oturum kapatıldı. Yerel kayıtların bu tarayıcıda korundu.');
                }}
                title={`${cloudUser.email} — Oturumu kapat`}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#222321]/16 text-[#222321] hover:bg-[#F8F7F4] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>✓ {cloudUser.displayName.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleAuth()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#222321]/18 bg-white text-[#222321] hover:border-[#D69A4A] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <span>{authBusy ? 'Bağlanıyor…' : 'Google ile Giriş'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate({view: 'atolye', tab: 'defter'})}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1C2A24] text-white hover:bg-[#273A32] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Award className="w-4 h-4 text-[#E5B869]" />
              <span className="hidden sm:inline">{tpSummary.rank.name} ·</span>
              <span className="font-mono text-[#F3D89E] tabular-nums">{tpSummary.totalTp} TP</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Expandable Search Bar */}
        {mobileSearchOpen && (
          <div className="lg:hidden border-t border-[#222321]/8 bg-[#FAF8F3] px-4 py-2.5 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#595B55] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setMobileSearchOpen(false);
                }}
                placeholder="Cihaz, mobilya veya terim ara…"
                aria-label="Sitede ara"
                className="w-full pl-9 pr-9 py-2 rounded-lg bg-white border border-[#222321]/16 text-sm text-[#1E201D] placeholder:text-[#595B55] focus:outline-none focus:border-[#D69A4A]"
              />
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                aria-label="Aramayı kapat"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#595B55] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {globalResults.length > 0 && (
              <div className="bg-white border border-[#222321]/12 rounded-xl overflow-hidden divide-y divide-[#222321]/8 max-h-64 overflow-y-auto">
                {globalResults.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={r.onClick}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#F8F7F4] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1E201D] truncate">{r.title}</div>
                      <div className="text-[11px] text-[#595B55] truncate">{r.sub}</div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F0E8] text-[#79543B] shrink-0">
                      {r.kind}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Bottom Row: Centered Spacious Primary Navigation (Desktop) */}
        <nav
          aria-label="Ana bölümler"
          className="hidden md:flex items-center justify-center gap-10 h-12 border-t border-[#222321]/8 bg-white text-[15px] font-semibold text-[#30312E]"
        >
          {navItems.map((item) => {
            const active =
              route.view === item.id ||
              (item.id === 'atolye' && route.view === 'home');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'atolye'
                    ? navigate({view: 'home'})
                    : navigate({view: item.id})
                }
                className={`h-full px-2 inline-flex items-center border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1C2A24] border-[#D69A4A]'
                    : 'text-[#555752] border-transparent hover:text-[#1C2A24]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {authNotice && (
        <div
          role="status"
          className="max-w-[1200px] w-full mx-auto px-6 pt-3"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#FAF8F3] border border-[#D69A4A]/50 text-xs text-[#222321]">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="text-[#79543B] font-semibold cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* ATÖLYE SUB-NAVIGATION */}
      {(route.view === 'home' || route.view === 'atolye') && (
        <div className="bg-[#F8F7F4] border-b border-[#222321]/10">
          <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 py-3 flex items-center justify-center gap-2.5 overflow-x-auto">
            {[
              {id: 'guides', label: 'Makine ve Alet Rehberi', active: route.view === 'home', onClick: () => navigate({view: 'home'})},
              {id: 'maliyet', label: 'm³ Maliyet Hesabı', active: route.view === 'atolye' && (route.tab ?? 'maliyet') === 'maliyet', onClick: () => navigate({view: 'atolye', tab: 'maliyet'})},
              {id: 'pafta', label: 'Levha Pafta (3 mm Kerf)', active: route.view === 'atolye' && route.tab === 'pafta', onClick: () => navigate({view: 'atolye', tab: 'pafta'})},
              {id: 'defter', label: 'Ustanın Defteri', active: route.view === 'atolye' && route.tab === 'defter', onClick: () => navigate({view: 'atolye', tab: 'defter'})},
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={sub.onClick}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  sub.active
                    ? 'bg-[#222321] text-[#F4F0E8]'
                    : 'text-[#353733] hover:bg-[#DFD9CC]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE SECTION CONTENT */}
      <main id="ust" className="flex-1 pb-16 md:pb-0">
        {route.view === 'landing' && (
          <LandingPageView
            experienceMode={experienceMode}
            onSelectExperienceMode={handleSelectExperience}
            onNavigate={(target) => navigate({view: target})}
          />
        )}

        {route.view === 'ogren' && (
          <>
            <section className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4" role="group" aria-label="Atölye deneyim modu seçimi">
                {EXPERIENCE_MODES.map((m) => {
                  const active = experienceMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectExperience(m.id)}
                      className={`text-left px-5 py-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1C2A24] text-white border-[#1C2A24] shadow-sm'
                          : 'bg-[#F8F7F4] text-[#1E201D] border-[#222321]/12 hover:border-[#D69A4A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-base">{m.title}</span>
                        {active && <span className="text-xs font-semibold text-[#E5B869] shrink-0">✓ Aktif</span>}
                      </div>
                      <div className={`text-sm mt-1 ${active ? 'text-[#CFE0D6]' : 'text-[#555752]'}`}>
                        {m.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
            <OgrenMasteryView
              ustalik={ustalik}
              experienceMode={experienceMode}
              onChangeExperienceMode={handleSelectExperience}
              onOpenTool={(slug) => navigate({view: 'product', productSlug: slug})}
              onGoToGuides={() => navigate({view: 'home'})}
            />
          </>
        )}

        {route.view === 'sozluk' && <GlossaryView initialQuery={glossaryInitialQuery} />}

        {route.view === 'tasarla' && (
          <AiRoomDesignerView
            experienceMode={experienceMode}
            onOpenEquipment={() => {
              setEquipmentFirstTime(false);
              setEquipmentModalOpen(true);
            }}
            onOpenIn3DWorkshop={(designId) =>
              navigate({view: 'mobilya', customDesignId: designId})
            }
            onSendCustomPartsToWorkbench={(parts, woodId) => {
              setCustomPlan({parts, woodId});
              navigate({view: 'atolye', tab: 'pafta'});
            }}
          />
        )}

        {route.view === 'montaj' && (
          <Suspense
            fallback={
              <div className="flex items-center justify-center min-h-[50vh] text-[#5c5248]">
                Montaj kılavuzu yükleniyor…
              </div>
            }
          >
            <AssemblyInstructionStudio
              furnitureId={route.furnitureId}
              a11y={a11y}
              onBack={() => navigate({view: 'mobilya'})}
            />
          </Suspense>
        )}

        {route.view === 'mobilya' && (
          <FurnitureLibraryView
            ustalik={ustalik}
            experienceMode={experienceMode}
            a11ySettings={a11y}
            initialCustomDesignId={route.customDesignId ?? null}
            onChangeExperienceMode={handleSelectExperience}
            onSendToWorkbench={(modelId) =>
              navigate({view: 'atolye', tab: 'maliyet', modelId})
            }
            onOpenTool={(slug) => navigate({view: 'product', productSlug: slug})}
            onOpenAssemblyGuide={(furnitureId) => navigate({view: 'montaj', furnitureId})}
            onDownloadDesignGuide={async (furnitureId) => {
              const guide = await import('./engine/assembly/exportGuide');
              const file = await guide.buildFurnitureGuideDownload(furnitureId);
              await guide.downloadBlobsSequentially([file]);
            }}
          />
        )}

        {route.view === 'atolye' && (
          <AtolyeHubView
            ustalik={ustalik}
            initialTab={route.tab ?? 'maliyet'}
            initialModelId={route.modelId ?? null}
            customParts={customPlan?.parts ?? null}
            customWoodId={customPlan?.woodId ?? null}
            onOpenIn3DWorkshop={(designId) =>
              navigate({view: 'mobilya', customDesignId: designId})
            }
          />
        )}

        {route.view === 'home' && (
          <>
            {/* ============================================================= */}
            {/* 3 EXPERIENCE MODES — EVDE TEMEL / HOBİ / MARANGOZHANE         */}
            {/* ============================================================= */}
            <section className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3" role="group" aria-label="Atölye deneyim modu seçimi">
                {EXPERIENCE_MODES.map((m) => {
                  const active = experienceMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectExperience(m.id)}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#222321] text-[#F4F0E8] border-[#222321] shadow-sm'
                          : 'bg-[#FAF8F3] text-[#222321] border-[#222321]/12 hover:border-[#D69A4A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{m.title}</span>
                        {active && <span className="text-[11px] font-semibold text-[#D69A4A] shrink-0">✓ Aktif</span>}
                      </div>
                      <div className={`text-xs mt-1 ${active ? 'text-[#D8BE98]' : 'text-[#595B55]'}`}>
                        {m.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ============================================================= */}
            {/* EDITORIAL HERO SECTION — TALAŞ v2                             */}
            {/* ============================================================= */}
            <section className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-12 lg:pt-10 lg:pb-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                {/* Left Editorial Narrative Column */}
                <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#595B55]">
                      <span>{getExperienceMeta(experienceMode).badge}</span>
                      <span aria-hidden="true">·</span>
                      <span>3B Makine Kılavuzları</span>
                      <span aria-hidden="true">·</span>
                      <span>Kesim ve Maliyet Planlama</span>
                    </div>

                    <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.25rem] leading-[1.06] text-[#222321] tracking-tight">
                      {getExperienceMeta(experienceMode).heroTitle}
                    </h1>

                    <p className="text-base sm:text-[1.06rem] text-[#454742] leading-relaxed max-w-[52ch]">
                      {getExperienceMeta(experienceMode).heroDesc}
                    </p>

                    <p className="text-xs font-mono tracking-wide text-[#79543B]">
                      Keşfet → Etkileş → Anla → Uygula → Ustalaş
                    </p>
                  </div>

                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate({view: 'product', productSlug: 'bosch-gts-254'})}
                        className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-[#222321] text-[#F4F0E8] text-sm font-semibold hover:bg-[#30312E] transition-colors cursor-pointer"
                      >
                        <Compass className="w-4 h-4 text-[#D69A4A]" aria-hidden="true" />
                        <span>Tezgâh Testeresi · 3B Kılavuzu Başlat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate({view: 'ogren'})}
                        className="inline-flex items-center gap-2 px-5 py-3.5 rounded-md border border-[#222321]/22 text-sm font-medium text-[#222321] hover:bg-[#EBE5D8] transition-colors cursor-pointer"
                      >
                        <span>Ustalık Parkurları (Öğren)</span>
                      </button>
                    </div>

                    {/* Resume / Reference Progress Bar */}
                    <div className="pt-4 border-t border-[#222321]/12 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="space-y-0.5">
                        <div className="text-[#595B55]">
                          {lastVisitedProduct
                            ? 'Kaldığın yerden devam et'
                            : '3B Makine Stüdyosu ve Etkileşimli Görevler Hazır'}
                        </div>
                        <div className="font-medium text-[#222321]">
                          {resumeProduct.fullName} ·{' '}
                          <span className="font-mono tabular-nums text-[#79543B]">
                            Puan {resumeScore.total}/100 · {resumeProgress.inspectedPartIds.length}/
                            {resumeTotalParts} parça · {resumeScore.completedActivities}/20 görev
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({view: 'product', productSlug: resumeProduct.slug})}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#79543B] hover:text-[#222321] cursor-pointer"
                      >
                        <span>{resumeScore.total > 0 ? 'Devam Et' : 'İncelemeye Başla'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: 16:9 açılış görselleri (atölye → dijital CAD) */}
                <div className="lg:col-span-6 relative min-h-[300px]">
                  <SiteAcilisHero variant="card" className="h-full min-h-[300px] lg:min-h-[420px]" />
                  <div className="absolute bottom-5 left-5 right-5 z-10 flex items-end justify-between gap-4 text-[#F4F0E8] pointer-events-none">
                    <div>
                      <div className="text-[11px] font-mono text-[#D8BE98]">
                        01 · REFERANS DİJİTAL KILAVUZ
                      </div>
                      <div className="font-editorial text-xl leading-snug">
                        Tezgâh Testeresi · 3B Rehber
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({view: 'product', productSlug: 'bosch-gts-254'})}
                      className="pointer-events-auto px-3.5 py-2 rounded bg-[#D69A4A] text-[#222321] text-xs font-semibold hover:bg-[#E2AA5E] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      3B İncele
                    </button>
                  </div>
                </div>
              </div>

              {/* Unified Ecosystem Quick Strip (TALAŞ v1 + v2 Pillars) */}
              <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => navigate({view: 'ogren'})}
                  className="text-left p-5 rounded-lg bg-[#FAF8F3] border border-[#222321]/12 hover:border-[#D69A4A] transition-colors cursor-pointer flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[#79543B]">ÖĞREN</div>
                    <div className="font-editorial text-lg text-[#222321] mt-0.5">
                      Temel Ustalık Parkurları
                    </div>
                    <div className="text-xs text-[#595B55] mt-1">
                      Kerf, kavela, 45° gönye, çekmece rayı ve masa kayıt hesabı
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#79543B] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate({view: 'mobilya'})}
                  className="text-left p-5 rounded-lg bg-[#FAF8F3] border border-[#222321]/12 hover:border-[#D69A4A] transition-colors cursor-pointer flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[#79543B]">MOBİLYA</div>
                    <div className="font-editorial text-lg text-[#222321] mt-0.5">
                      Mimari İmalat Kütüphanesi
                    </div>
                    <div className="text-xs text-[#595B55] mt-1">
                      3B kesit, milimetrik kesim listesi, gönye açıları ve donanım
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#79543B] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate({view: 'atolye', tab: 'maliyet'})}
                  className="text-left p-5 rounded-lg bg-[#FAF8F3] border border-[#222321]/12 hover:border-[#D69A4A] transition-colors cursor-pointer flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[#79543B]">ATÖLYE · PLANLAMA</div>
                    <div className="font-editorial text-lg text-[#222321] mt-0.5">
                      m³ Maliyet ve 2D Levha Paftası
                    </div>
                    <div className="text-xs text-[#595B55] mt-1">
                      Gerçek kereste bütçesi, firesiz levha kesimi ve Ustalık Defteri
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#79543B] shrink-0" />
                </button>
              </div>
            </section>

            {/* ============================================================= */}
            {/* MULTI-CRITERIA WORKSHOP SEARCH & DIRECT PRODUCT LAUNCHER      */}
            {/* ============================================================= */}
            <section
              id="arama"
              className="border-y border-[#222321]/12 bg-[#EBE5D8]/55 py-10"
              aria-label="Atölye cihaz arama"
            >
              <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-2xl">
                    <Search
                      className="w-4 h-4 text-[#595B55] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cihaz türü veya işlem ara (ör. tezgâh testeresi, boyuna kesim, zımpara...)"
                      aria-label="Cihaz türü veya işlem ara"
                      className="w-full pl-10 pr-10 py-3 rounded-md bg-[#FAF8F3] border border-[#222321]/18 text-sm text-[#222321] placeholder:text-[#6B6D67] focus:border-[#D69A4A] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Aramayı temizle"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595B55] hover:text-[#222321]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowFilters((v) => !v)}
                      className={`inline-flex items-center gap-2 px-4 py-3 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                        showFilters
                          ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                          : 'bg-[#FAF8F3] text-[#222321] border-[#222321]/18 hover:border-[#D69A4A]'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Detaylı Filtreler</span>
                    </button>

                    {hasActiveSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCategory('all');
                          setSelectedBrand('all');
                          setSelectedLevel('all');
                          setSelectedOperation('all');
                        }}
                        className="text-xs font-medium text-[#79543B] hover:text-[#222321] underline underline-offset-4 cursor-pointer"
                      >
                        Sıfırla
                      </button>
                    )}
                  </div>
                </div>

                {showFilters && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                    <label className="block space-y-1 text-xs text-[#4E504B]">
                      <span>Kategori</span>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-md bg-[#FAF8F3] border border-[#222321]/18 text-sm text-[#222321]"
                      >
                        <option value="all">Tüm Kategoriler</option>
                        {CATALOG_CATEGORIES.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.number}. {c.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1 text-xs text-[#4E504B]">
                      <span>Marka</span>
                      <select
                        value={selectedBrand}
                        onChange={(e) => setSelectedBrand(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-md bg-[#FAF8F3] border border-[#222321]/18 text-sm text-[#222321]"
                      >
                        <option value="all">Tüm Markalar</option>
                        {allBrands.map((brand) => (
                          <option key={brand} value={brand}>
                            {brand}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1 text-xs text-[#4E504B]">
                      <span>İşlem Türü</span>
                      <select
                        value={selectedOperation}
                        onChange={(e) => setSelectedOperation(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-md bg-[#FAF8F3] border border-[#222321]/18 text-sm text-[#222321]"
                      >
                        <option value="all">Tüm İşlemler</option>
                        {ALL_OPERATIONS.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1 text-xs text-[#4E504B]">
                      <span>Öğrenme Seviyesi</span>
                      <select
                        value={selectedLevel}
                        onChange={(e) => setSelectedLevel(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-md bg-[#FAF8F3] border border-[#222321]/18 text-sm text-[#222321]"
                      >
                        <option value="all">Tüm Seviyeler</option>
                        <option value="Başlangıç">Başlangıç</option>
                        <option value="Orta">Orta</option>
                        <option value="İleri">İleri</option>
                      </select>
                    </label>
                  </div>
                )}

                {hasActiveSearch && (
                  <div className="pt-2 space-y-4">
                    <div className="text-xs font-mono text-[#595B55]">
                      {filteredProducts.length} / {ALL_PRODUCTS.length} cihaz eşleşti
                    </div>

                    {filteredProducts.length === 0 ? (
                      <div className="p-8 rounded-lg bg-[#FAF8F3] border border-[#222321]/12 text-center text-sm text-[#555752]">
                        Arama ölçütlerine uygun cihaz bulunamadı. Filtreleri gevşeterek tekrar deneyebilirsin.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredProducts.slice(0, 18).map((product) => (
                          <ProductCard
                            key={product.slug}
                            product={product}
                            onOpen={() => navigate({view: 'product', productSlug: product.slug})}
                          />
                        ))}
                      </div>
                    )}
                    {filteredProducts.length > 18 && (
                      <p className="text-xs text-[#595B55]">
                        İlk 18 sonuç gösteriliyor. Aramanı daraltarak aradığın modele doğrudan ulaşabilirsin.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* ============================================================= */}
            {/* 9 THEMATIC WORKSHOP CATEGORIES (01 - 09)                      */}
            {/* ============================================================= */}
            <section id="kategoriler" className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-16 space-y-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-mono text-[#79543B]">ATÖLYE BÖLÜMLERİ</div>
                  <h2 className="font-editorial text-3xl sm:text-4xl text-[#222321]">
                    Tematik Makine ve Alet Kütüphanesi
                  </h2>
                </div>
                <div className="text-xs font-mono tabular-nums text-[#595B55]">
                  {ALL_TYPES.length} cihaz türü · {ALL_PRODUCTS.length} bağımsız ürün sayfası
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {CATALOG_CATEGORIES.map((cat) => {
                  const productCount = cat.types.reduce((s, t) => s + t.products.length, 0);
                  const readyCount = cat.types.reduce(
                    (s, t) => s + t.products.filter((p) => p.hasInteractive3D).length,
                    0
                  );

                  return (
                    <article
                      key={cat.id}
                      className="hc-surface group bg-[#FAF8F3] border border-[#222321]/12 rounded-lg overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D69A4A]"
                    >
                      <button
                        type="button"
                        onClick={() => navigate({view: 'category', categorySlug: cat.slug})}
                        className="text-left flex-1 flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#2B2C29] relative">
                          {cat.coverImage ? (
                            <img
                              src={toRelativeAsset(cat.coverImage)}
                              alt={cat.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <CategoryBlueprintVisual
                              variant={cat.blueprintVariant || 'dust'}
                              categoryNumber={cat.number}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-[#222321]/55 via-transparent to-transparent" />
                          <span className="absolute top-3.5 left-4 font-mono text-xs font-medium text-[#F4F0E8] bg-[#222321]/75 px-2 py-0.5 rounded">
                            {cat.number}
                          </span>
                        </div>

                        <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-2">
                            <h3 className="font-editorial text-xl text-[#222321] group-hover:text-[#79543B] transition-colors">
                              {cat.name}
                            </h3>
                            <p className="text-sm text-[#4E504B] leading-relaxed">{cat.description}</p>
                          </div>

                          <div className="pt-3 border-t border-[#222321]/10 flex items-center justify-between text-xs text-[#595B55] font-mono tabular-nums">
                            <span>
                              {cat.types.length} tür · {productCount} model
                            </span>
                            <span className={readyCount > 0 ? 'text-[#79543B] font-semibold' : ''}>
                              {readyCount}/{productCount} 3B Hazır
                            </span>
                          </div>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>

          </>
        )}
      </main>

      <footer className="bg-[#F8F7F4] border-t border-[#222321]/10 py-6">
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 flex items-center justify-center text-xs text-[#595B55]">
          <span>TALAŞ · 3B Marangozluk ve Mobilya Stüdyosu</span>
        </div>
      </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Mobil ana menü"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#222321]/12 grid grid-cols-6 h-14"
      >
        {navItems.map((item) => {
            const active =
              route.view === item.id ||
              (item.id === 'atolye' && route.view === 'home');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'atolye'
                    ? navigate({view: 'home'})
                    : navigate({view: item.id})
                }
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-center px-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1C2A24] bg-[#F8F7F4] border-t-2 border-[#D69A4A]'
                    : 'text-[#595B55]'
                }`}
              >
                {item.id === 'landing'
                  ? 'Giriş'
                  : item.id === 'tasarla'
                    ? 'Tasarla'
                    : item.id === 'sozluk'
                      ? 'Sözlük'
                      : item.label}
              </button>
            );
          })}
      </nav>

      {/* Help & Safety Dialog (WCAG 2.2 AA: role=dialog, aria-modal, focus trap, Escape close) */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#222321]/65 flex items-center justify-center p-4"
          onClick={closeHelp}
        >
          <div
            ref={helpModalRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
            className="bg-[#FAF8F3] border border-[#222321]/16 rounded-xl max-w-lg w-full p-6 space-y-4 text-[#222321]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 id="help-modal-title" className="font-editorial text-xl">Yardım, Kısayollar ve Güvenlik</h3>
              <button
                type="button"
                aria-label="Yardım penceresini kapat"
                onClick={() => setHelpOpen(false)}
                className="p-1 text-[#595B55] hover:text-[#222321] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[#30312E] list-disc pl-5 leading-relaxed">
              <li>
                <strong>3B Sahne Kontrolü:</strong> Sol tuşla sürükleyip 360° döndür, tekerlekle
                yakınlaştır, parçaların üzerine tıklayarak işlevini ve güvenlik kurallarını incele.
              </li>
              <li>
                <strong>Öğren Parkurları:</strong> Temel ahşap işleme disiplinlerinde kerf, kavela,
                gönye, lif yönü, masa montajı ve boyama hesaplarını çözerek Ustalık Puanı (TP) kazan.
              </li>
              <li>
                <strong>Mobilya ve Atölye:</strong> Mimari mobilya modellerini 3B atölyede incele,
                AR ile odana yerleştir, kesim listesini m³ kereste bütçesi ve 2B levha paftasına aktar.
              </li>
              <li>
                <strong>Erişilebilirlik:</strong> Üst çubuktan Yazı Boyutu (A / A+ / A++), Yüksek Kontrast
                ve klavyeden Esc tuşuyla pencereleri hızla kontrol edebilirsin.
              </li>
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-4 py-2 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-semibold cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
      {sharedOverlays}
    </div>
  );
}

function ProductCard({product, onOpen}: {product: ProductEntry; onOpen: () => void}) {
  return (
    <div className="hc-surface bg-[#FAF8F3] border border-[#222321]/12 rounded-lg overflow-hidden flex flex-col justify-between hover:border-[#D69A4A] transition-colors">
      <div className="p-3 pb-0">
        <ProductThumbnail product={product} />
      </div>
      <div className="p-5 pt-3.5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[#595B55]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#222321]">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{backgroundColor: product.palette.primary}}
              />
              {product.brand}
            </span>
          </div>
          <h3 className="font-editorial text-lg text-[#222321] leading-snug">{product.fullName}</h3>
          <p className="text-xs text-[#4E504B] leading-relaxed">{product.summary}</p>
        </div>

        <div className="pt-3 border-t border-[#222321]/10 flex items-center justify-end gap-3 text-xs">
          <button
            type="button"
            onClick={onOpen}
            className="font-semibold text-[#222321] hover:text-[#79543B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>3B İncele</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoryDetailView({
  category,
  onBack,
  onOpenProduct,
}: {
  category: CategoryEntry;
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
}) {
  return (
    <div className="min-h-screen bg-white text-[#1E201D]">
      <header className="sticky top-0 z-20 bg-[#F4F0E8]/95 border-b border-[#222321]/12">
        <div className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#30312E] hover:text-[#222321] whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Tüm Kategoriler</span>
          </button>

          <span className="font-editorial text-base font-medium text-[#222321] truncate">
            {category.number}. {category.name}
          </span>

          <span className="text-xs font-mono text-[#79543B] whitespace-nowrap">
            {category.types.reduce((s, t) => s + t.products.length, 0)} model
          </span>
        </div>
      </header>

      <main className="max-w-[1520px] mx-auto px-5 sm:px-8 lg:px-12 py-12 space-y-12">
        <section className="space-y-3 pb-8 border-b border-[#222321]/12">
          <div className="text-xs font-mono text-[#79543B]">
            KATEGORİ {category.number} · {category.types.length} CİHAZ TÜRÜ ·{' '}
            {category.types.reduce((s, t) => s + t.products.length, 0)} MODEL
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#222321]">{category.name}</h1>
          <p className="text-base text-[#4A4C47] max-w-2xl leading-relaxed">{category.description}</p>
        </section>

        <div className="space-y-10">
          {category.types.map((type) => (
            <section key={type.slug} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl text-[#222321]">
                    <span className="font-mono text-sm text-[#79543B] mr-2.5">{type.number}</span>
                    {type.name}
                  </h2>
                  <p className="text-sm text-[#555752] mt-1">{type.description}</p>
                </div>
                <a
                  href={`./kilavuzlar/${category.slug}/${type.slug}/index.html`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F3] border border-[#222321]/15 text-xs font-semibold text-[#79543B] hover:bg-[#222321] hover:text-[#F4F0E8] hover:border-[#222321] transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <span>{type.learningLevel} Sınıf</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {type.products.map((product) => (
                  <ProductCard
                    key={product.slug}
                    product={product}
                    onOpen={() => onOpenProduct(product.slug)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
