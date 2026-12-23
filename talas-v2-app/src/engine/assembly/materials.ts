import * as THREE from 'three';
import type {WoodSpeciesId} from '../../data/furnitureCatalog';
import {WOOD_SPECIES} from '../../data/furnitureCatalog';
import type {GrainDirection} from './types';

function seedRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeWoodTexture(hex: string, grain: GrainDirection, seed: number): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const cx = cv.getContext('2d')!;
  cx.fillStyle = hex;
  cx.fillRect(0, 0, 512, 512);
  const rnd = seedRng(seed);
  const alongX = grain === 'along_x';
  for (let i = 0; i < 220; i++) {
    const alpha = 0.04 + rnd() * 0.08;
    cx.strokeStyle = `rgba(62,42,24,${alpha})`;
    cx.lineWidth = 0.6 + rnd() * 1.4;
    cx.beginPath();
    if (alongX) {
      const y = rnd() * 512;
      cx.moveTo(0, y);
      cx.bezierCurveTo(170, y + (rnd() - 0.5) * 18, 340, y + (rnd() - 0.5) * 18, 512, y + (rnd() - 0.5) * 12);
    } else {
      const x = rnd() * 512;
      cx.moveTo(x, 0);
      cx.bezierCurveTo(x + (rnd() - 0.5) * 16, 170, x + (rnd() - 0.5) * 16, 340, x + (rnd() - 0.5) * 12, 512);
    }
    cx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(alongX ? 2.2 : 1.1, alongX ? 1.1 : 2.2);
  tex.anisotropy = 8;
  if ('colorSpace' in tex) (tex as THREE.Texture & {colorSpace: string}).colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodMaterial(
  woodId: WoodSpeciesId,
  grain: GrainDirection,
  partSeed: number
): THREE.MeshStandardMaterial {
  const base = WOOD_SPECIES[woodId]?.swatchHex || '#DFC59B';
  const map = makeWoodTexture(base, grain, partSeed);
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.82,
    metalness: 0.02,
    bumpMap: map,
    bumpScale: 0.018,
  });
}

export function createHighlightMaterial(base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const m = base.clone();
  m.emissive = new THREE.Color(0xffa640);
  m.emissiveIntensity = 0.35;
  return m;
}

export function createGhostMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xd8e8ff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.9,
    metalness: 0,
    depthWrite: false,
  });
}

export function studioLights(scene: THREE.Scene) {
  scene.add(new THREE.AmbientLight(0xfff6eb, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.05);
  key.position.set(3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe0c8, 0.38);
  fill.position.set(-4, 3, -2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xc8d8ff, 0.25);
  rim.position.set(0, 2, -5);
  scene.add(rim);
}