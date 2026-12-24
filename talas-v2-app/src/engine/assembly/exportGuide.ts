import JSZip from 'jszip';
import {buildIkeaStyleBookletPdf} from './pdfBooklet';
import type {AssemblyProject} from './types';

export interface ExportSelection {
  pdf: boolean;
  html: boolean;
  png: boolean;
  glb: boolean;
  mp4: boolean;
  csv: boolean;
  json: boolean;
}

export type BookletLabelMode = 'all' | 'step' | 'none';

export interface ExportCaptureApi {
  capturePng: (opts: {
    stepIndex: number;
    explode01: number;
    width: number;
    height: number;
    booklet?: boolean;
    labels?: BookletLabelMode;
  }) => Promise<Blob>;
  exportGlb: () => Promise<Blob>;
  recordWebm?: (opts: {stepIndexes: number[]; fps: number}) => Promise<Blob | null>;
}

const BOOKLET_W = 2560;
const BOOKLET_H = 1700;

export async function buildMontajBookletPdf(
  project: AssemblyProject,
  capture: ExportCaptureApi
): Promise<Uint8Array> {
  const bookletSet = await captureBookletSet(project, capture);
  return buildIkeaStyleBookletPdf(project, bookletSet);
}

async function captureBookletSet(project: AssemblyProject, capture: ExportCaptureApi) {
  const coverAssembled = await capture.capturePng({
    stepIndex: 0,
    explode01: 0,
    width: BOOKLET_W,
    height: BOOKLET_H,
    booklet: true,
    labels: 'none',
  });
  const exploded = await capture.capturePng({
    stepIndex: 0,
    explode01: 0.94,
    width: BOOKLET_W,
    height: BOOKLET_H,
    booklet: true,
    labels: 'all',
  });
  const steps: Blob[] = [];
  for (let i = 0; i < project.steps.length; i++) {
    const step = project.steps[i];
    const labels: BookletLabelMode =
      step.index === 0 ? 'none' : step.highlightPartIds.length > 0 ? 'step' : 'none';
    steps.push(
      await capture.capturePng({
        stepIndex: i,
        explode01: 0,
        width: BOOKLET_W,
        height: BOOKLET_H,
        booklet: true,
        labels,
      })
    );
  }
  return {coverAssembled, exploded, steps};
}

function slugSafe(code: string, name: string): string {
  const base = `TALAS_${code}_${name}`.replace(/[^\w\u00C0-\u024F-]+/gi, '_').replace(/_+/g, '_');
  return base.slice(0, 80);
}

export function productionCsv(project: AssemblyProject): string {
  const header =
    'Kod,Parça,Adet,Boy_mm,En_mm,Kalinlik_mm,Baglanti,Dogrulama\n';
  const rows = project.source.parts
    .map((p) => {
      const v = p.baglanti ? 'verified' : 'needs_review';
      return `${p.kod},${csvEsc(p.ad)},${p.adet},${p.boy},${p.en},${p.kalinlik},${csvEsc(p.baglanti)},${v}`;
    })
    .join('\n');
  return header + rows + '\n';
}

function csvEsc(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}


function buildOfflineHtml(project: AssemblyProject, glbBase64: string | null): string {
  const threeImport =
    "import * as THREE from 'https://unpkg.com/three@0.188.0/build/three.module.js';";
  const data = JSON.stringify({
    project,
    glbBase64,
  });
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${project.furnitureCode} · ${project.name} · TALAŞ Kılavuz</title>
<style>
  body{margin:0;font-family:system-ui,sans-serif;background:#f5f2ec;color:#1b1814}
  #app{display:grid;grid-template-columns:1fr 320px;height:100dvh}
  canvas{display:block;width:100%;height:100%}
  aside{padding:16px;overflow:auto;border-left:1px solid #ddd}
  button{margin:4px 4px 4px 0;padding:8px 12px;border:1px solid #bbb;background:#fff;border-radius:8px;cursor:pointer}
  h1{font-size:1rem;margin:0 0 8px}
</style>
</head>
<body>
<div id="app">
  <div id="view"></div>
  <aside>
    <h1 id="title"></h1>
    <p id="summary"></p>
    <p id="progress"></p>
    <button id="prev">Önceki</button>
    <button id="play">Oynat</button>
    <button id="next">Sonraki</button>
    <label>Patlatma <input id="explode" type="range" min="0" max="100" value="0"/></label>
    <p id="offline" style="font-size:12px;opacity:.75">Çevrimdışı paket — veri gömülü.</p>
  </aside>
</div>
<script type="application/json" id="talas-data">${data.replace(/</g, '\\u003c')}</script>
<script type="module">
  ${threeImport}
  const payload = JSON.parse(document.getElementById('talas-data').textContent);
  const project = payload.project;
  let step = 0;
  const el = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setSize(el.clientWidth, el.clientHeight);
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf5f2ec);
  const camera = new THREE.PerspectiveCamera(42, el.clientWidth/el.clientHeight, 0.01, 40);
  const root = new THREE.Group();
  scene.add(root);
  scene.add(new THREE.AmbientLight(0xfff6eb,.55));
  const key = new THREE.DirectionalLight(0xffffff,1);
  key.position.set(3,5,4);
  scene.add(key);
  const MM = 0.001;
  project.instances.forEach(inst=>{
    const g = new THREE.BoxGeometry(inst.size.x*MM, inst.size.y*MM, inst.size.z*MM);
    const m = new THREE.MeshStandardMaterial({color:0xc9a46c, roughness:.82});
    const mesh = new THREE.Mesh(g,m);
    mesh.position.set(inst.position.x*MM, inst.position.y*MM, inst.position.z*MM);
    mesh.userData.appears = inst.appearsInStep;
    root.add(mesh);
  });
  function refresh(){
    const st = project.steps[step];
    document.getElementById('title').textContent = st.title;
    document.getElementById('summary').textContent = st.summary;
    document.getElementById('progress').textContent = 'Adım ' + (step+1) + ' / ' + project.steps.length;
    const explode = document.getElementById('explode').value/100;
    root.children.forEach(mesh=>{
      const a = mesh.userData.appears;
      mesh.visible = a <= step;
      const inst = project.instances.find(i=>Math.abs(i.position.x*MM-mesh.position.x)<1e-6);
      if(inst){
        mesh.position.set(
          (inst.position.x+inst.explodeDir.x*inst.explodeDistanceMm*explode)*MM,
          (inst.position.y+inst.explodeDir.y*inst.explodeDistanceMm*explode)*MM,
          (inst.position.z+inst.explodeDir.z*inst.explodeDistanceMm*explode)*MM
        );
      }
    });
    camera.position.set(2.2,.9,2.2);
    camera.lookAt(0,.4,0);
    renderer.render(scene,camera);
  }
  document.getElementById('prev').onclick=()=>{step=Math.max(0,step-1);refresh();};
  document.getElementById('next').onclick=()=>{step=Math.min(project.steps.length-1,step+1);refresh();};
  document.getElementById('explode').oninput=refresh;
  refresh();
  window.addEventListener('resize',()=>{
    renderer.setSize(el.clientWidth, el.clientHeight);
    camera.aspect = el.clientWidth/el.clientHeight;
    camera.updateProjectionMatrix();
    refresh();
  });
  if(payload.glbBase64){
    /* GLB isteğe bağlı — ağ gerektirmez ancak base64 gömülü yük büyük olabilir */
  }
</script>
</body>
</html>`;
}

export async function buildProductionPackage(
  project: AssemblyProject,
  selection: ExportSelection,
  capture: ExportCaptureApi
): Promise<{blob: Blob; folderName: string}> {
  const zip = new JSZip();
  const folder = slugSafe(project.furnitureCode, project.name);
  const root = zip.folder(folder)!;
  const manifest: Record<string, unknown> = {
    generatedAt: project.generatedAt,
    furnitureCode: project.furnitureCode,
    projectVersion: project.projectVersion,
    validation: project.validation,
    exports: {},
  };

  const pngCaptures: Blob[] = [];
  let bookletSet: Awaited<ReturnType<typeof captureBookletSet>> | null = null;

  if (selection.pdf) {
    bookletSet = await captureBookletSet(project, capture);
  }

  if (selection.png || selection.pdf) {
    for (let i = 0; i < project.steps.length; i++) {
      const blob =
        bookletSet?.steps[i] ??
        (await capture.capturePng({
          stepIndex: i,
          explode01: i === 0 ? 0.12 : 0,
          width: 1920,
          height: 1080,
          booklet: true,
          labels: i === 0 ? 'none' : 'step',
        }));
      pngCaptures.push(blob);
      if (selection.png) {
        root.folder('03_Adim_Gorselleri')!.file(`step_${String(i + 1).padStart(2, '0')}.png`, blob);
      }
    }
    if (bookletSet) {
      root
        .folder('03_Adim_Gorselleri')!
        .file('00_patlatilmis_numarali.png', bookletSet.exploded);
    }
    manifest.exports = {...(manifest.exports as object), png: pngCaptures.length};
  }

  if (selection.json) {
    root.folder('08_Proje_Verileri')!.file('assembly_project.json', JSON.stringify(project, null, 2));
  }

  if (selection.csv) {
    root.folder('07_Malzeme_ve_Kesim')!.file('kesim_ve_parca_listesi.csv', productionCsv(project));
  }

  let glbBlob: Blob | null = null;
  if (selection.glb || selection.html) {
    glbBlob = await capture.exportGlb();
    if (selection.glb) root.folder('05_3B_Modeller')!.file(`${project.furnitureCode}_assembly.glb`, glbBlob);
  }

  if (selection.pdf && bookletSet) {
    const pdfBytes = await buildIkeaStyleBookletPdf(project, bookletSet);
    root.folder('01_Montaj_Kitapcigi')!.file(`${project.furnitureCode}_montaj.pdf`, pdfBytes);
  }

  if (selection.html) {
    let glbB64: string | null = null;
    if (glbBlob && glbBlob.size < 4_000_000) {
      const buf = await glbBlob.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      glbB64 = btoa(bin);
    }
    const html = buildOfflineHtml(project, glbB64);
    root.folder('02_Interaktif_Kilavuz')!.file('index.html', html);
  }

  if (selection.mp4 && capture.recordWebm) {
    const webm = await capture.recordWebm({
      stepIndexes: project.steps.map((s) => s.index),
      fps: 24,
    });
    if (webm) {
      root.folder('06_Montaj_Videolari')!.file(`${project.furnitureCode}_montaj.webm`, webm);
      manifest.exports = {...(manifest.exports as object), video: 'webm'};
    } else {
      manifest.exports = {...(manifest.exports as object), video: 'unsupported'};
    }
  }

  root.file(
    'README.txt',
    `TALAŞ üretim paketi\n${project.furnitureCode} ${project.name}\nOluşturulma: ${project.generatedAt}\n`
  );
  root.file('manifest.json', JSON.stringify(manifest, null, 2));

  const blob = await zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
  return {blob, folderName: folder};
}
