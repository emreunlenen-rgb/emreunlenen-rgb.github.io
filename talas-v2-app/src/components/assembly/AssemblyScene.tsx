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
  const dragRef = useRef<{active: boolean; x: number; y: number}>({active: false, x: 0, y: 0});
  const viewRef = useRef({stepIndex, explode01, playing, playbackSpeed});
  viewRef.current = {stepIndex, explode01, playing, playbackSpeed};
  const projectRef = useRef(project);
  projectRef.current = project;
  const [gpuError, setGpuError] = useState<string | null>(null);

  const layoutKey = `${project.furnitureId}:${project.dims.w}:${project.dims.d}:${project.dims.h}`;

  const applyView = (step: number, explode: number) => {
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
    const cam = stepDef.camera;
    orbitRef.current.target.set(
      sceneScaleFromMm(cam.target.x),
      sceneScaleFromMm(cam.target.y),
      sceneScaleFromMm(cam.target.z)
    );
    orbitRef.current.dist = sceneScaleFromMm(cam.distMm);
    orbitRef.current.theta = cam.azimuth;
    orbitRef.current.phi = cam.elevation;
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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    mount.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.02, 80);
    cameraRef.current = camera;

    meshesRef.current.clear();
    const proj = projectRef.current;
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

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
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

    const onPointerDown = (e: PointerEvent) => {
      dragRef.current = {active: true, x: e.clientX, y: e.clientY};
    };
    const onPointerUp = () => {
      dragRef.current.active = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      orbitRef.current.theta -= dx * 0.005;
      orbitRef.current.phi = Math.max(0.12, Math.min(1.2, orbitRef.current.phi + dy * 0.004));
    };
    const onWheel = (e: WheelEvent) => {
      orbitRef.current.dist = Math.max(1.1, Math.min(5.5, orbitRef.current.dist + e.deltaY * 0.002));
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('wheel', onWheel, {passive: true});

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
        applyView(v.stepIndex, Math.min(1, v.explode01 + localExplode));
      } else {
        applyView(v.stepIndex, v.explode01);
      }
      updateCamera();
      renderer.render(scene, camera);
    };
    animRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animRef.current);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [layoutKey, reducedMotion]);

  useEffect(() => {
    applyView(stepIndex, explode01);
  }, [stepIndex, explode01, project]);

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      const stepDef = project.steps[stepIndex];
      if (!stepDef) return;
      orbitRef.current.theta = stepDef.camera.azimuth;
      orbitRef.current.phi = stepDef.camera.elevation;
      orbitRef.current.dist = sceneScaleFromMm(stepDef.camera.distMm);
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
      applyView(si, ex);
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
      applyView(stepIndex, explode01);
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
        applyView(si, si === 0 ? 0.35 : 0);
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
      <div ref={mountRef} className="absolute inset-0 touch-none" aria-label="3B montaj sahnesi" />
    </div>
  );
});

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}