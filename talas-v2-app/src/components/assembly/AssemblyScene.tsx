import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import type {AssemblyProject} from '../../engine/assembly/types';
import {instanceWorldPosition, sceneScaleFromMm} from '../../engine/assembly/layoutMasaRect';
import {
  createGhostMaterial,
  createHighlightMaterial,
  createWoodMaterial,
  studioLights,
} from '../../engine/assembly/materials';
import {createRoundedBoxGeometry} from '../../engine/assembly/geometry';
import {compositeRenderWithBookletLabels} from '../../engine/assembly/drawBookletLabels';
import type {BookletLabelMode} from '../../engine/assembly/exportGuide';
import {fitOrbitToAssembly} from '../../engine/assembly/frameAssemblyCamera';

export interface AssemblySceneHandle {
  capturePng: (opts: {
    stepIndex: number;
    explode01: number;
    width: number;
    height: number;
    booklet?: boolean;
    labels?: BookletLabelMode;
  }) => Promise<Blob>;
  exportGlb: () => Promise<Blob>;
  recordWebm: (opts: {stepIndexes: number[]; fps: number}) => Promise<Blob | null>;
  resetCamera: () => void;
}

interface AssemblySceneProps {
  project: AssemblyProject;
  stepIndex: number;
  explode01: number;
  playing: boolean;
  playbackSpeed: number;
  reducedMotion: boolean;
  onStepAutoAdvance?: () => void;
}

export const AssemblyScene = forwardRef<AssemblySceneHandle, AssemblySceneProps>(function AssemblyScene(
  {project, stepIndex, explode01, playing, playbackSpeed, reducedMotion},
  ref
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const meshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const animRef = useRef<number>(0);
  const orbitRef = useRef({theta: 0.62, phi: 0.36, dist: 2.3, target: new THREE.Vector3(0, 0.38, 0)});
  const orbitLimitsRef = useRef({minDist: 0.5, maxDist: 8, panMax: 1.2});
  const dragRef = useRef<{mode: 'none' | 'orbit' | 'pan'; x: number; y: number; button: number}>({
    mode: 'none',
    x: 0,
    y: 0,
    button: 0,
  });
  const viewRef = useRef({stepIndex, explode01, playing, playbackSpeed});
  viewRef.current = {stepIndex, explode01, playing, playbackSpeed};
  const projectRef = useRef(project);
  projectRef.current = project;
  const [gpuError, setGpuError] = useState<string | null>(null);

  const layoutKey = `${project.furnitureId}:${project.dims.w}:${project.dims.d}:${project.dims.h}`;

  const refreshOrbitLimits = (proj: AssemblyProject) => {
    const {w, d, h} = proj.dims;
    const spanMm = Math.sqrt(w * w + d * d + h * h);
    const radius = sceneScaleFromMm(spanMm * 0.5);
    orbitLimitsRef.current = {
      minDist: Math.max(0.28, radius * 0.22),
      maxDist: Math.max(10, radius * 7.5),
      panMax: Math.max(sceneScaleFromMm(Math.max(w, d, h)) * 1.1, 0.6),
    };
  };

  const clampOrbit = () => {
    const lim = orbitLimitsRef.current;
    const o = orbitRef.current;
    const phiMin = -1.48;
    const phiMax = 1.48;
    o.phi = Math.max(phiMin, Math.min(phiMax, o.phi));
    o.dist = Math.max(lim.minDist, Math.min(lim.maxDist, o.dist));
    const pMax = lim.panMax;
    o.target.x = Math.max(-pMax, Math.min(pMax, o.target.x));
    o.target.y = Math.max(0.02, Math.min(pMax, o.target.y));
    o.target.z = Math.max(-pMax, Math.min(pMax, o.target.z));
  };

  const applyMeshesForStep = (step: number, explode: number) => {
    const proj = projectRef.current;
    const stepDef = proj.steps[step];
    if (!stepDef) return;
    proj.instances.forEach((inst) => {
      const mesh = meshesRef.current.get(inst.id);
      if (!mesh) return;
      const visible = step === 0 || inst.appearsInStep <= step;
      mesh.visible = visible;
      if (!visible) return;
      const pos = instanceWorldPosition(inst, explode);
      mesh.position.set(sceneScaleFromMm(pos.x), sceneScaleFromMm(pos.y), sceneScaleFromMm(pos.z));
      const isHighlight = stepDef.highlightPartIds.includes(inst.id);
      const isGhost = inst.appearsInStep > step && step > 0;
      const baseMat = mesh.userData.baseMat as THREE.MeshStandardMaterial;
      mesh.material = isHighlight
        ? createHighlightMaterial(baseMat)
        : isGhost
          ? createGhostMaterial()
          : baseMat;
    });
  };

  const applyStepCamera = (step: number) => {
    const proj = projectRef.current;
    const stepDef = proj.steps[step];
    const camera = cameraRef.current;
    if (!stepDef || !camera) return;
    const cam = stepDef.camera;
    const ex = viewRef.current.explode01;
    const fit = fitOrbitToAssembly({
      project: proj,
      stepIndex: step,
      explode01: ex,
      camera,
      azimuth: cam.azimuth,
      elevation: cam.elevation,
    });
    orbitRef.current.target.copy(fit.target);
    orbitRef.current.dist = fit.dist;
    orbitRef.current.theta = fit.theta;
    orbitRef.current.phi = fit.phi;
    clampOrbit();
  };

  const updateCamera = () => {
    const cam = cameraRef.current;
    if (!cam) return;
    const o = orbitRef.current;
    const x = o.target.x + o.dist * Math.cos(o.phi) * Math.sin(o.theta);
    const y = o.target.y + o.dist * Math.sin(o.phi);
    const z = o.target.z + o.dist * Math.cos(o.phi) * Math.cos(o.theta);
    cam.position.set(x, y, z);
    cam.lookAt(o.target);
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    setGpuError(null);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f2ec);
    sceneRef.current = scene;
    studioLights(scene);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
    } catch {
      setGpuError('3B görüntüleyici (WebGL) başlatılamadı.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, reducedMotion ? 1 : 1.75));
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    mount.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.02, 120);
    cameraRef.current = camera;

    meshesRef.current.clear();
    const proj = projectRef.current;
    refreshOrbitLimits(proj);
    proj.instances.forEach((inst, idx) => {
      const geo = createRoundedBoxGeometry(
        sceneScaleFromMm(inst.size.x),
        sceneScaleFromMm(inst.size.y),
        sceneScaleFromMm(inst.size.z),
        0.004
      );
      const mat = createWoodMaterial(inst.materialKey, inst.grain, idx + 1);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.rotation.set(inst.rotation.x, inst.rotation.y, inst.rotation.z);
      mesh.userData.baseMat = mat;
      mesh.userData.inst = inst;
      scene.add(mesh);
      meshesRef.current.set(inst.id, mesh);
    });

    const floorPad = Math.max(sceneScaleFromMm(proj.dims.w), sceneScaleFromMm(proj.dims.d)) * 1.35 + 0.35;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(floorPad, floorPad),
      new THREE.MeshStandardMaterial({color: 0xefe9df, roughness: 0.95})
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    requestAnimationFrame(resize);
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const panCamera = (dx: number, dy: number) => {
      const o = orbitRef.current;
      const worldUp = new THREE.Vector3(0, 1, 0);
      const viewDir = new THREE.Vector3()
        .subVectors(camera.position, o.target)
        .normalize();
      const right = new THREE.Vector3().crossVectors(worldUp, viewDir).normalize();
      const camUp = new THREE.Vector3().crossVectors(viewDir, right).normalize();
      const scale = o.dist * 0.0022;
      o.target.addScaledVector(right, -dx * scale);
      o.target.addScaledVector(camUp, dy * scale);
      clampOrbit();
    };

    const onPointerDown = (e: PointerEvent) => {
      const pan = e.button === 2 || e.button === 1 || e.shiftKey;
      dragRef.current = {
        mode: pan ? 'pan' : 'orbit',
        x: e.clientX,
        y: e.clientY,
        button: e.button,
      };
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dragRef.current.button === e.button) dragRef.current.mode = 'none';
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        /* capture yok */
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (dragRef.current.mode === 'none') return;
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      if (dragRef.current.mode === 'pan') {
        panCamera(dx, dy);
        return;
      }
      orbitRef.current.theta -= dx * 0.0065;
      orbitRef.current.phi += dy * 0.0055;
      clampOrbit();
    };
    const onWheel = (e: WheelEvent) => {
      const o = orbitRef.current;
      const zoom = 1 + e.deltaY * 0.0012;
      o.dist *= zoom;
      clampOrbit();
    };
    const onContextMenu = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('wheel', onWheel, {passive: true});
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    let playT = 0;
    let lastT = performance.now();
    const tick = (t: number) => {
      animRef.current = requestAnimationFrame(tick);
      const dt = (t - lastT) * 0.001;
      lastT = t;
      const v = viewRef.current;
      if (v.playing && !reducedMotion) {
        playT += dt * v.playbackSpeed;
        const localExplode = (Math.sin(playT) + 1) * 0.06;
        applyMeshesForStep(v.stepIndex, Math.min(1, v.explode01 + localExplode));
      } else {
        applyMeshesForStep(v.stepIndex, v.explode01);
      }
      updateCamera();
      renderer.render(scene, camera);
    };
    applyMeshesForStep(viewRef.current.stepIndex, viewRef.current.explode01);
    applyStepCamera(viewRef.current.stepIndex);
    updateCamera();
    animRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animRef.current);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [layoutKey, reducedMotion]);

  useEffect(() => {
    refreshOrbitLimits(project);
  }, [project]);

  useEffect(() => {
    applyMeshesForStep(stepIndex, explode01);
    applyStepCamera(stepIndex);
  }, [stepIndex, explode01, layoutKey, project]);

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      applyStepCamera(stepIndex);
    },
    capturePng: async ({stepIndex: si, explode01: ex, width, height, booklet, labels}) => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      if (!renderer || !scene || !camera) throw new Error('Sahne hazır değil');
      const prev = renderer.getSize(new THREE.Vector2());
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      applyMeshesForStep(si, ex);
      applyStepCamera(si);
      updateCamera();
      const labelMode: BookletLabelMode = labels ?? (booklet ? 'step' : 'none');
      const blob =
        booklet || labelMode !== 'none'
          ? await compositeRenderWithBookletLabels({
              renderer,
              scene,
              camera,
              project: projectRef.current,
              meshes: meshesRef.current,
              stepIndex: si,
              labelMode,
              width,
              height,
              whiteBackground: !!booklet,
            })
          : await new Promise<Blob>((resolve, reject) => {
              renderer.render(scene, camera);
              renderer.domElement.toBlob(
                (b) => (b ? resolve(b) : reject(new Error('PNG oluşturulamadı'))),
                'image/png'
              );
            });
      renderer.setSize(prev.x, prev.y, false);
      camera.aspect = prev.x / prev.y;
      camera.updateProjectionMatrix();
      applyMeshesForStep(stepIndex, explode01);
      updateCamera();
      return blob;
    },
    exportGlb: () =>
      new Promise<Blob>((resolve, reject) => {
        const scene = sceneRef.current;
        if (!scene) {
          reject(new Error('Sahne yok'));
          return;
        }
        const group = new THREE.Group();
        project.instances.forEach((inst) => {
          const mesh = meshesRef.current.get(inst.id)?.clone();
          if (!mesh) return;
          const pos = instanceWorldPosition(inst, 0);
          mesh.position.set(sceneScaleFromMm(pos.x), sceneScaleFromMm(pos.y), sceneScaleFromMm(pos.z));
          mesh.name = inst.id;
          group.add(mesh);
        });
        const exporter = new GLTFExporter();
        exporter.parse(
          group,
          (gltf) => {
            const data = gltf as ArrayBuffer;
            resolve(new Blob([data], {type: 'model/gltf-binary'}));
          },
          (err) => reject(err),
          {binary: true}
        );
      }),
    recordWebm: async ({stepIndexes, fps}) => {
      const renderer = rendererRef.current;
      const canvas = renderer?.domElement;
      if (!canvas || typeof MediaRecorder === 'undefined') return null;
      const stream = canvas.captureStream(fps);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : null;
      if (!mime) return null;
      const rec = new MediaRecorder(stream, {mimeType: mime});
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, {type: mime}));
      });
      rec.start();
      for (const si of stepIndexes) {
        applyMeshesForStep(si, si === 0 ? 0.35 : 0);
        applyStepCamera(si);
        updateCamera();
        renderer!.render(sceneRef.current!, cameraRef.current!);
        await wait(1000 / fps);
      }
      rec.stop();
      return done;
    },
  }));

  return (
    <div className="absolute inset-0 w-full h-full min-h-[260px]">
      {gpuError && (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-[#5c5248] px-6 text-center z-10">
          {gpuError}
        </p>
      )}
      <div
        ref={mountRef}
        className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
        aria-label="3B montaj sahnesi — sürükle: döndür, sağ tık veya Shift+sürükle: kaydır, tekerlek: yakınlaştır"
      />
    </div>
  );
});

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}