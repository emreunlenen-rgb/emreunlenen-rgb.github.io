import {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {ArrowRight, CheckCircle2, Ruler, Wrench} from 'lucide-react';
import {
  FURNITURE_CATALOG,
  WOOD_SPECIES,
  calculateLumberCost,
  type FurnitureModel,
} from '../data/furnitureCatalog';
import {toggleFurnitureCompleted, type UstalikState} from '../engine/ustalikStore';
import {
  getExperienceMeta,
  getRecommendedDevices,
  type ExperienceMode,
} from '../engine/experienceStore';
import {ProductThumbnail} from './ProductThumbnail';

interface FurnitureLibraryViewProps {
  ustalik: UstalikState;
  experienceMode: ExperienceMode;
  onSendToWorkbench: (modelId: string) => void;
  onOpenTool: (productSlug: string) => void;
}

function Furniture3DPreview({model}: {model: FurnitureModel}) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'low-power'});
    } catch {
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#272826');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#FFFBF2', '#4F493F', 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF5E6', 1.8);
    key.position.set(2.5, 4, 2.5);
    scene.add(key);

    // Subtle studio floor grid disc
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.8, 40),
      new THREE.MeshStandardMaterial({color: '#2F302D', roughness: 0.9, metalness: 0.05})
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Build parametric 3D furniture geometry from exact catalog dimensions (mm -> meters)
    const species = WOOD_SPECIES[model.woodMat] ?? WOOD_SPECIES.oak;
    const woodMat = new THREE.MeshStandardMaterial({
      color: species.swatchHex,
      roughness: 0.56,
      metalness: 0.04,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(species.swatchHex).multiplyScalar(0.84),
      roughness: 0.62,
      metalness: 0.04,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      color: '#DCD5C7',
      roughness: 0.9,
      metalness: 0.01,
    });

    const group = new THREE.Group();
    const w = (model.dims.w || 1000) / 1000;
    const d = (model.dims.d || 600) / 1000;
    const h = (model.dims.h || 740) / 1000;
    const topT = (model.dims.topT || model.dims.seatT || 28) / 1000;
    const legB = (model.dims.legB || 48) / 1000;
    const overhang = (model.dims.overhang ?? 45) / 1000;
    const splayRad = THREE.MathUtils.degToRad(model.dims.splayDeg ?? 0);

    if (model.category === 'masa') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, topT, d), woodMat);
      top.position.y = h - topT / 2;
      group.add(top);

      const legH = h - topT;
      const lx = Math.max(0.1, w / 2 - overhang - legB / 2);
      const lz = Math.max(0.1, d / 2 - overhang - legB / 2);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(legB, legH, legB), darkWoodMat);
          leg.position.set(sx * lx, legH / 2, sz * lz);
          leg.rotation.z = -sx * splayRad * 0.7;
          leg.rotation.x = sz * splayRad * 0.5;
          group.add(leg);
        }
      }
      // Aprons
      const apronH = 0.072;
      const longApron = new THREE.Mesh(new THREE.BoxGeometry(lx * 2, apronH, 0.022), darkWoodMat);
      longApron.position.set(0, h - topT - apronH / 2, lz);
      const longApron2 = longApron.clone();
      longApron2.position.z = -lz;
      const shortApron = new THREE.Mesh(new THREE.BoxGeometry(0.022, apronH, lz * 2), darkWoodMat);
      shortApron.position.set(lx, h - topT - apronH / 2, 0);
      const shortApron2 = shortApron.clone();
      shortApron2.position.x = -lx;
      group.add(longApron, longApron2, shortApron, shortApron2);
    } else if (model.category === 'sandalye') {
      const seatH = (model.dims.seatH || 450) / 1000;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(w, topT, d), woodMat);
      seat.position.y = seatH;
      group.add(seat);

      const lx = w / 2 - legB * 0.75;
      const lz = d / 2 - legB * 0.75;
      // Front legs
      for (const sx of [-1, 1]) {
        const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(legB, seatH, legB), darkWoodMat);
        frontLeg.position.set(sx * lx, seatH / 2, lz);
        group.add(frontLeg);
        // Tall rear back posts
        const rearLeg = new THREE.Mesh(new THREE.BoxGeometry(legB, h, legB), darkWoodMat);
        rearLeg.position.set(sx * lx, h / 2, -lz);
        rearLeg.rotation.x = -0.06;
        group.add(rearLeg);
      }
      // Backrest slats
      for (let i = 0; i < 3; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(lx * 2, 0.055, 0.018), woodMat);
        slat.position.set(0, seatH + 0.14 + i * 0.11, -lz - 0.02);
        group.add(slat);
      }
    } else if (model.category === 'kanepe') {
      const seatH = (model.dims.seatH || 420) / 1000;
      // Base frame + 4 legs + armrests + backrest + cushions
      const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.075, d), darkWoodMat);
      baseFrame.position.y = seatH - 0.09;
      group.add(baseFrame);

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, seatH - 0.09, 0.055), darkWoodMat);
          leg.position.set(sx * (w / 2 - 0.06), (seatH - 0.09) / 2, sz * (d / 2 - 0.06));
          group.add(leg);
        }
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, d), woodMat);
        arm.position.set(sx * (w / 2 - 0.028), seatH + 0.06, 0);
        group.add(arm);
      }
      const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.13, 0.12, d - 0.08), cushionMat);
      seatCushion.position.set(0, seatH + 0.01, 0.02);
      const backCushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.13, 0.34, 0.14), cushionMat);
      backCushion.position.set(0, seatH + 0.22, -d / 2 + 0.11);
      backCushion.rotation.x = -0.14;
      group.add(seatCushion, backCushion);
    } else {
      // Tabure (3-leg or 4-leg stool)
      const isThreeLeg = /uc_ayak|üç/i.test(model.id + model.name);
      const seat = isThreeLeg
        ? new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, topT, 28), woodMat)
        : new THREE.Mesh(new THREE.BoxGeometry(w, topT, d), woodMat);
      seat.position.y = h - topT / 2;
      group.add(seat);

      const legCount = isThreeLeg ? 3 : 4;
      const legH = h - topT;
      for (let i = 0; i < legCount; i++) {
        const a = (i / legCount) * Math.PI * 2 + Math.PI / 4;
        const r = Math.min(w, d) * 0.36;
        const leg = new THREE.Mesh(new THREE.BoxGeometry(legB * 0.85, legH, legB * 0.85), darkWoodMat);
        leg.position.set(Math.cos(a) * r, legH / 2, Math.sin(a) * r);
        leg.rotation.z = -Math.cos(a) * (splayRad || 0.1);
        leg.rotation.x = Math.sin(a) * (splayRad || 0.1);
        group.add(leg);
      }
      // Footrest rung ring
      const rung = new THREE.Mesh(
        new THREE.TorusGeometry(Math.min(w, d) * 0.35, 0.014, 10, 24),
        darkWoodMat
      );
      rung.rotation.x = Math.PI / 2;
      rung.position.y = legH * 0.36;
      group.add(rung);
    }

    scene.add(group);

    const box = new THREE.Box3().setFromObject(group);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.6);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 30);
    camera.position.set(center.x + maxDim * 1.35, center.y + maxDim * 0.85, center.z + maxDim * 1.45);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(center);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;
    controls.update();

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const nw = container.clientWidth || 520;
      const nh = container.clientHeight || 320;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envRT.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
    };
  }, [model]);

  return (
    <div
      ref={mountRef}
      className="w-full h-[300px] sm:h-[340px] rounded-lg overflow-hidden border border-[#222321]/14 bg-[#272826]"
    />
  );
}

export function FurnitureLibraryView({
  ustalik,
  experienceMode,
  onSendToWorkbench,
  onOpenTool,
}: FurnitureLibraryViewProps) {
  const [catFilter, setCatFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string>(FURNITURE_CATALOG[0]?.id ?? 'kuzey_masa');

  const filtered = useMemo(() => {
    if (catFilter === 'all') return FURNITURE_CATALOG;
    return FURNITURE_CATALOG.filter((m) => m.category === catFilter);
  }, [catFilter]);

  const activeModel =
    FURNITURE_CATALOG.find((m) => m.id === selectedId) ?? filtered[0] ?? FURNITURE_CATALOG[0];

  const cost = useMemo(
    () =>
      calculateLumberCost(activeModel.parts, {
        woodId: activeModel.woodMat,
        hardwareItems: activeModel.hardware.length,
      }),
    [activeModel]
  );

  const isCompleted = ustalik.completedFurnitureIds.includes(activeModel.id);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 space-y-10">
      {/* Header Band */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#222321]/12">
        <div className="space-y-3 max-w-2xl">
          <div className="text-xs font-mono text-[#79543B]">
            ÖZGÜN MİMARİ MOBİLYA KÜTÜPHANESİ · {FURNITURE_CATALOG.length} TAM İMALAT PLANI
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#222321] leading-[1.08]">
            Kesim listesi, gönye açısı ve 3B kesit tek ekranda.
          </h1>
          <p className="text-base text-[#4A4C47] leading-relaxed">
            Masa, sandalye, tabure ve masif kanepe modellerinin milimetrik parça tabloları, birleştirme
            detayları, gerçek m³ kereste maliyetleri ve adım adım montaj kılavuzları.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'Tümü (13)'],
            ['masa', 'Masalar'],
            ['sandalye', 'Sandalyeler'],
            ['tabure', 'Tabureler'],
            ['kanepe', 'Kanepe'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCatFilter(key)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                catFilter === key
                  ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                  : 'bg-[#FAF8F3] text-[#222321] border-[#222321]/14 hover:border-[#D69A4A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Split: Model List (Left) + Selected Architectural Dossier (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-2.5">
          {filtered.map((item) => {
            const active = item.id === activeModel.id;
            const done = ustalik.completedFurnitureIds.includes(item.id);
            const species = WOOD_SPECIES[item.woodMat] ?? WOOD_SPECIES.oak;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[#222321] text-[#F4F0E8] border-[#222321]'
                    : 'bg-[#FAF8F3] text-[#222321] border-[#222321]/12 hover:border-[#D69A4A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-mono ${active ? 'text-[#D69A4A]' : 'text-[#79543B]'}`}>
                    {item.code} · {item.categoryLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs"
                      style={{backgroundColor: species.swatchHex}}
                    />
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#D69A4A]" />}
                  </span>
                </div>
                <div className="font-editorial text-lg leading-snug">{item.name}</div>
                <div className={`text-xs ${active ? 'text-[#F4F0E8]/72' : 'text-[#595B55]'}`}>
                  {item.dims.w} × {item.dims.d} × {item.dims.h} mm · {item.difficulty}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Model Full Technical Dossier */}
        <div className="lg:col-span-8 bg-[#FAF8F3] border border-[#222321]/12 rounded-xl p-6 sm:p-8 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-mono text-[#79543B]">
                {activeModel.code} · {activeModel.wood} · {activeModel.difficulty}
              </div>
              <h2 className="font-editorial text-3xl text-[#222321]">{activeModel.name}</h2>
              <p className="text-sm text-[#4E504B]">{activeModel.subtitle}</p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleFurnitureCompleted(activeModel.id, activeModel.name)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold border cursor-pointer ${
                  isCompleted
                    ? 'bg-[#3E6B48] text-white border-[#3E6B48]'
                    : 'bg-[#F4F0E8] text-[#222321] border-[#222321]/18 hover:border-[#D69A4A]'
                }`}
              >
                {isCompleted ? '✓ Tamamlandı (+150 TP)' : 'Planı Tamamla (+150 TP)'}
              </button>
              <button
                type="button"
                onClick={() => onSendToWorkbench(activeModel.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#30312E] cursor-pointer"
              >
                <span>Maliyet & Paftaya Aktar</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D69A4A]" />
              </button>
            </div>
          </div>

          {/* Real-Time Parametric 3D Preview */}
          <Furniture3DPreview model={activeModel} />

          {/* Key Specs & Real m³ Cost Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
              <div className="text-[11px] text-[#595B55]">Dış Ölçüler</div>
              <div className="font-mono text-sm font-semibold text-[#222321] mt-0.5 tabular-nums">
                {activeModel.dims.w}×{activeModel.dims.d}×{activeModel.dims.h}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
              <div className="text-[11px] text-[#595B55]">Net Kereste / Ağırlık</div>
              <div className="font-mono text-sm font-semibold text-[#222321] mt-0.5 tabular-nums">
                {cost.netM3.toFixed(3)} m³ · {cost.weightKg.toFixed(1)} kg
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
              <div className="text-[11px] text-[#595B55]">Tahmini Toplam Maliyet</div>
              <div className="font-mono text-sm font-semibold text-[#79543B] mt-0.5 tabular-nums">
                {cost.totalCostTl.toLocaleString('tr-TR')} ₺
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10">
              <div className="text-[11px] text-[#595B55]">Toplam Parça</div>
              <div className="font-mono text-sm font-semibold text-[#222321] mt-0.5 tabular-nums">
                {cost.partCount} adet
              </div>
            </div>
          </div>

          {/* Joinery & Angles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10 flex items-start gap-2.5">
              <Ruler className="w-4 h-4 text-[#79543B] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#222321]">Kritik Kesim Açıları</div>
                <div className="text-[#4E504B] mt-0.5">{activeModel.keyAngle}</div>
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F4F0E8] border border-[#222321]/10 flex items-start gap-2.5">
              <Wrench className="w-4 h-4 text-[#79543B] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#222321]">Birleştirme Tekniği</div>
                <div className="text-[#4E504B] mt-0.5">{activeModel.joinery}</div>
              </div>
            </div>
          </div>

          {/* Cut List Table */}
          <div className="space-y-2.5">
            <h3 className="font-editorial text-xl text-[#222321]">Milimetrik Kesim Listesi</h3>
            <div className="overflow-x-auto rounded-lg border border-[#222321]/12">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#222321] text-[#F4F0E8] font-mono">
                    <th className="px-3 py-2.5">Kod</th>
                    <th className="px-3 py-2.5">Parça</th>
                    <th className="px-3 py-2.5">Adet</th>
                    <th className="px-3 py-2.5">Boy × En × Kal. (mm)</th>
                    <th className="px-3 py-2.5">Açılar</th>
                    <th className="px-3 py-2.5">Bağlantı</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222321]/10 bg-white">
                  {activeModel.parts.map((p) => (
                    <tr key={p.kod + p.ad}>
                      <td className="px-3 py-2 font-mono font-semibold text-[#79543B]">{p.kod}</td>
                      <td className="px-3 py-2 font-medium text-[#222321]">{p.ad}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{p.adet}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">
                        {p.boy} × {p.en} × {p.kalinlik}
                      </td>
                      <td className="px-3 py-2 text-[#4E504B]">
                        {p.aciSol} / {p.aciSag}
                      </td>
                      <td className="px-3 py-2 text-[#4E504B]">{p.baglanti}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mode-Based Device Recommendations for This Furniture Model */}
          <div className="pt-4 border-t border-[#222321]/12 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="text-[11px] font-mono text-[#79543B]">
                  {getExperienceMeta(experienceMode).badge} · ÖNERİLEN CİHAZLAR
                </div>
                <h3 className="font-editorial text-xl text-[#222321]">
                  Bu mobilyayı hangi cihazlarla üretebilirsin?
                </h3>
              </div>
              <span className="text-xs text-[#595B55]">
                Seçili deneyim moduna göre 108 cihazdan eşleştirildi
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {label: 'Kesim İçin', rec: getRecommendedDevices('kesim', experienceMode)[0]},
                {label: 'Delme & Birleştirme İçin', rec: getRecommendedDevices('delme', experienceMode)[0]},
                {label: 'Zımpara & Yüzey İçin', rec: getRecommendedDevices('zimpara', experienceMode)[0]},
              ]
                .filter((x) => Boolean(x.rec))
                .map(({label, rec}) => (
                  <div
                    key={label + rec.product.slug}
                    className="p-3 rounded-lg bg-[#F4F0E8] border border-[#222321]/12 flex flex-col gap-2"
                  >
                    <div className="text-[11px] font-mono text-[#79543B]">{label}</div>
                    <ProductThumbnail product={rec.product} allowQuickUpload={false} />
                    <div className="font-semibold text-sm text-[#222321]">{rec.product.fullName}</div>
                    <p className="text-xs text-[#4E504B] leading-snug flex-1">{rec.reasonTr}</p>
                    <button
                      type="button"
                      onClick={() => onOpenTool(rec.product.slug)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#222321] text-[#F4F0E8] text-xs font-semibold hover:bg-[#353733] cursor-pointer"
                    >
                      <span>Bu Cihazı 3B İncele</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Hardware & Assembly Steps */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
            <div className="md:col-span-5 space-y-2">
              <h3 className="font-editorial text-lg text-[#222321]">Donanım Listesi</h3>
              <ul className="space-y-1.5 text-xs text-[#4E504B] list-disc pl-4">
                {activeModel.hardware.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-7 space-y-2">
              <h3 className="font-editorial text-lg text-[#222321]">Adım Adım İmalat Sırası</h3>
              <ol className="space-y-2 text-xs text-[#30312E] list-decimal pl-4 leading-relaxed">
                {activeModel.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
