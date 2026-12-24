import * as THREE from 'three';
import type {AssemblyProject, PartInstance} from './types';
import {formatInstanceDimsMm, instanceNumber} from './partNumbering';

type LabelMode = 'all' | 'step' | 'none';

export async function compositeRenderWithBookletLabels(opts: {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  project: AssemblyProject;
  meshes: Map<string, THREE.Mesh>;
  stepIndex: number;
  labelMode: LabelMode;
  width: number;
  height: number;
  whiteBackground: boolean;
}): Promise<Blob> {
  const {renderer, scene, camera, project, meshes, stepIndex, labelMode, width, height, whiteBackground} = opts;
  const prevBg = scene.background;
  if (whiteBackground) {
    scene.background = new THREE.Color(0xffffff);
  }

  renderer.render(scene, camera);

  const composite = document.createElement('canvas');
  composite.width = width;
  composite.height = height;
  const ctx = composite.getContext('2d');
  if (!ctx) throw new Error('2D canvas yok');

  if (whiteBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(renderer.domElement, 0, 0, width, height);

  if (labelMode !== 'none') {
    const stepDef = project.steps[stepIndex];
    const stepPartIds = new Set([
      ...(stepDef?.highlightPartIds ?? []),
      ...(stepDef?.partIds ?? []),
    ]);
    for (const inst of project.instances) {
      const mesh = meshes.get(inst.id);
      if (!mesh || !mesh.visible) continue;
      if (labelMode === 'step' && stepPartIds.size > 0 && !stepPartIds.has(inst.id)) {
        continue;
      }
      drawPartCallout(ctx, camera, mesh, inst, project, width, height);
    }
  }

  if (whiteBackground && prevBg) {
    scene.background = prevBg;
  }

  return new Promise((resolve, reject) => {
    composite.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG birleştirme hatası'))), 'image/png', 0.92);
  });
}

function drawPartCallout(
  ctx: CanvasRenderingContext2D,
  camera: THREE.PerspectiveCamera,
  mesh: THREE.Mesh,
  inst: PartInstance,
  project: AssemblyProject,
  width: number,
  height: number
) {
  const box = new THREE.Box3().setFromObject(mesh);
  const center = box.getCenter(new THREE.Vector3());
  const corners = [
    new THREE.Vector3(box.max.x, center.y, center.z),
    new THREE.Vector3(box.min.x, center.y, center.z),
    new THREE.Vector3(center.x, box.max.y, center.z),
    new THREE.Vector3(center.x, box.min.y, center.z),
  ];

  let best = projectToScreen(center, camera, width, height);
  for (const c of corners) {
    const p = projectToScreen(c, camera, width, height);
    if (p.depth < best.depth) best = p;
  }
  if (best.depth > 1) return;

  const num = instanceNumber(project, inst.id);
  const code = inst.partCode;
  const dims = formatInstanceDimsMm(inst);
  const anchorX = best.x + (best.x < width / 2 ? -48 : 48);
  const anchorY = best.y + (best.y < height / 2 ? -28 : 28);

  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(best.x, best.y);
  ctx.lineTo(anchorX, anchorY);
  ctx.stroke();

  const r = 13;
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(anchorX, anchorY - 18, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), anchorX, anchorY - 18);

  const tx = anchorX + (anchorX < width / 2 ? -72 : 72);
  const ty = anchorY + 6;
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = anchorX < width / 2 ? 'right' : 'left';
  ctx.fillText(code, tx, ty);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#333333';
  ctx.fillText(dims, tx, ty + 16);
}

function projectToScreen(
  v: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): {x: number; y: number; depth: number} {
  const p = v.clone().project(camera);
  return {
    x: (p.x * 0.5 + 0.5) * width,
    y: (-p.y * 0.5 + 0.5) * height,
    depth: p.z,
  };
}