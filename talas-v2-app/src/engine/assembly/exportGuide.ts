import {PDFDocument, StandardFonts, rgb} from 'pdf-lib';
import JSZip from 'jszip';
import threeModuleSource from 'three/build/three.module.js?raw';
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

export interface ExportCaptureApi {
  capturePng: (opts: {stepIndex: number; explode01: number; width: number; height: number}) => Promise<Blob>;
  exportGlb: () => Promise<Blob>;
  recordWebm?: (opts: {stepIndexes: number[]; fps: number}) => Promise<Blob | null>;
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

async function buildPdf(project: AssemblyProject, captures: Blob[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const cover = pdf.addPage([841.89, 595.28]);
  cover.drawText('TALAŞ · Üretim Montaj Kitapçığı', {x: 48, y: 520, size: 22, font: bold, color: rgb(0.12, 0.1, 0.08)});
  cover.drawText(`${project.furnitureCode} — ${project.name}`, {x: 48, y: 486, size: 16, font});
  cover.drawText(
    `Ölçü: ${project.dims.w} × ${project.dims.d} × ${project.dims.h} mm · ${project.source.wood}`,
    {x: 48, y: 462, size: 11, font}
  );
  cover.drawText(`Montaj adımı sayısı: ${project.steps.length}`, {x: 48, y: 442, size: 11, font});
  if (!project.validation.ok) {
    cover.drawText('UYARI: Doğrulanmamış veya eksik üretim verisi var.', {x: 48, y: 420, size: 10, font, color: rgb(0.7, 0.2, 0.1)});
  }
  if (captures[0]) {
    const img = await pdf.embedPng(await captures[0].arrayBuffer());
    const scale = Math.min(520 / img.width, 280 / img.height);
    cover.drawImage(img, {x: 260, y: 120, width: img.width * scale, height: img.height * scale});
  }

  let page = pdf.addPage([841.89, 595.28]);
  let y = 540;
  page.drawText('Parça listesi', {x: 48, y, size: 14, font: bold});
  y -= 22;
  project.source.parts.forEach((p) => {
    const line = `${p.kod} · ${p.ad} · ${p.adet}× · ${p.boy}×${p.en}×${p.kalinlik} mm`;
    page.drawText(line, {x: 56, y, size: 10, font});
    y -= 14;
    if (y < 72) {
      page = pdf.addPage([841.89, 595.28]);
      y = 540;
    }
  });

  for (let i = 0; i < project.steps.length; i++) {
    const step = project.steps[i];
    const cap = captures[i];
    const p = pdf.addPage([841.89, 595.28]);
    p.drawText(`ADIM ${String(step.index + 1).padStart(2, '0')} / ${String(project.steps.length).padStart(2, '0')}`, {
      x: 48,
      y: 548,
      size: 12,
      font: bold,
    });
    p.drawText(step.title, {x: 48, y: 526, size: 16, font: bold});
    const summary =
      step.summary.length > 220 ? `${step.summary.slice(0, 217)}…` : step.summary;
    p.drawText(summary, {x: 48, y: 504, size: 11, font});
    if (cap) {
      const img = await pdf.embedPng(await cap.arrayBuffer());
      const scale = Math.min(420 / img.width, 380 / img.height);
      p.drawImage(img, {x: 380, y: 100, width: img.width * scale, height: img.height * scale});
    }
  }

  return pdf.save();
}

function buildOfflineHtml(project: AssemblyProject, glbBase64: string | null, offlineThree: boolean): string {
  const threeImport = offlineThree ? "import * as THREE from './vendor/three.module.js';" : "import * as THREE from 'https://unpkg.com/three@0.188.0/build/three.module.js';";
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
  if (selection.png || selection.pdf) {
    for (let i = 0; i < project.steps.length; i++) {
      const blob = await capture.capturePng({stepIndex: i, explode01: i === 0 ? 0.15 : 0, width: 1920, height: 1080});
      pngCaptures.push(blob);
      if (selection.png) {
        root.folder('03_Adim_Gorselleri')!.file(`step_${String(i + 1).padStart(2, '0')}.png`, blob);
      }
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

  if (selection.pdf) {
    const pdfBytes = await buildPdf(project, pngCaptures);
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
    root.folder('02_Interaktif_Kilavuz')!.folder('vendor')!.file('three.module.js', threeModuleSource);
    const html = buildOfflineHtml(project, glbB64, true);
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

export const EXPORT_FORMATS = [
  {id: 'pdf' as const, label: 'PDF Montaj kitapçığı', supported: true},
  {id: 'html' as const, label: 'HTML interaktif kılavuz', supported: true},
  {id: 'png' as const, label: 'PNG adım görselleri', supported: true},
  {id: 'glb' as const, label: 'GLB 3B model', supported: true},
  {id: 'mp4' as const, label: 'WEBM montaj filmi', supported: true, note: 'Tarayıcı destekliyorsa WebM; MP4 sunucu render yok.'},
  {id: 'csv' as const, label: 'CSV üretim verisi', supported: true},
  {id: 'json' as const, label: 'JSON proje', supported: true},
  {id: 'zip' as const, label: 'Tam ZIP paketi', supported: true},
];