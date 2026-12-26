import type {EngineOptions, HardwareId, LoupeType, TalasManualInput, ToolId} from './manualTypes';
import {renderIsometricSvg} from './manualIsoSvg';

export type {EngineOptions, TalasManualInput} from './manualTypes';

export const HARDWARE_META: Record<HardwareId, {code: string; name: string; spec: string}> = {
  dowel_8x40: {code: 'D-0840', name: 'Yivli Ahşap Kavela', spec: 'Ø8 × 40 mm · Kayın'},
  dowel_10x50: {code: 'D-1050', name: 'Yivli Kayın Kavela', spec: 'Ø10 × 50 mm · Kanepe baza'},
  screw_m8x80: {code: 'V-M880', name: 'Köşe Bağlantı Cıvatası', spec: 'M8 × 80 mm · Alt kiriş'},
  screw_5x50: {code: 'V-0550', name: 'İç Izgara Vidası', spec: 'Ø5 × 50 mm · Gizli geçme'},
  screw_45x50: {code: 'V-4550', name: 'Köşe Takozu Vidası', spec: 'Ø4,5 × 50 mm · PH2'},
  figure8_fastener: {code: 'B-0800', name: 'Sekiz Biçimli Tabla Bağlantısı', spec: '30 × 16 × 3 mm · Çelik'},
  screw_35x16: {code: 'V-3516', name: 'Tabla Bağlantı Vidası', spec: 'Ø3,5 × 16 mm · PH2'},
  cam_lock: {code: 'M-1512', name: 'Minifiks Gövde', spec: 'Ø15 × 12 mm · Zamak'},
  corner_bracket: {code: 'L-4040', name: 'Köşe L-Braket', spec: '40 × 40 × 20 mm · Çelik'},
  wall_anchor_kit: {code: 'W-0860', name: 'Duvar Sabitleme Kiti', spec: 'L-Braket + Ø8 Dübel'},
  felt_pad: {code: 'K-2404', name: 'Zemin Koruyucu Keçe Ped', spec: 'Ø24 × 4 mm · Yapışkanlı'},
  wood_glue: {code: 'T-D300', name: 'D3 Beyaz Ahşap Tutkalı', spec: '60 ml · Geçmeler için'},
  shelf_pin: {code: 'R-0516', name: 'Çelik Raf Pimi', spec: 'Ø5 × 16 mm · Silindirik'},
};

const TOOL_META: Record<ToolId, {name: string; spec: string}> = {
  dowel_drill_8mm: {name: '8 mm Kavela Matkabı / Freze', spec: 'Derinlik stoperli Ø8 mm uç'},
  dowel_drill_10mm: {name: '10 mm Kavela Matkabı / Freze', spec: 'Derinlik stoperli Ø10 mm uç'},
  square_ruler: {name: 'Marangoz Gönyesi (90° / 45°)', spec: 'Çerçeve karelik kontrolü'},
  tape_measure: {name: 'Şerit Metre (3 m)', spec: 'AC = BD çapraz ölçüm'},
  rubber_mallet: {name: 'Lastik Tokmak', spec: 'İz bırakmayan kuru prova'},
  phillips_ph2: {name: 'Yıldız Tornavida (PH2)', spec: 'Nihai tork ve tabla vidası'},
  cordless_drill: {name: 'Akülü Vidalama', spec: 'Düşük devir / tork 6–8'},
  allen_key_4mm: {name: 'Alyan Anahtar (4 mm)', spec: 'Konfirmat ve cıvata sıkma'},
  bar_clamp: {name: 'Ahşap İşkence / Mengene', spec: 'Tutkal kuruması sabitleme'},
  forstner_bit_18mm: {name: 'Sekiz Bağlantı Aparatı / Ø18', spec: '3 mm yuva açma ucu'},
};

const esc = (s: string) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function hardwareSvg(id: HardwareId): string {
  const s = 'fill="#FFF" stroke="#171717" stroke-linecap="round" stroke-linejoin="round"';
  if (id === 'figure8_fastener') {
    return `<svg viewBox="0 0 120 90" ${s}><path d="M28 52 C20 47,22 36,34 33 C42 31,48 35,54 38 C60 35,68 29,79 29 C93 29,99 40,92 50 C86 58,71 59,61 53 C55 57,40 60,28 52 Z" stroke-width="2.1"/></svg>`;
  }
  return `<svg viewBox="0 0 120 90" ${s}><rect x="34" y="22" width="52" height="46" rx="6" stroke-width="2"/><circle cx="60" cy="45" r="11" stroke-width="1.6"/></svg>`;
}

function toolSvg(id: ToolId): string {
  const s = 'fill="#FFF" stroke="#171717" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg viewBox="0 0 120 76" ${s}><rect x="20" y="24" width="80" height="24" rx="4" stroke-width="2"/><circle cx="60" cy="36" r="5" fill="#171717" stroke="none"/></svg>`;
}

function loupeSvg(type: LoupeType): string {
  const s = 'fill="none" stroke="#171717" stroke-linecap="round" stroke-linejoin="round"';
  if (type === 'diagonal_check') {
    return `<svg viewBox="0 0 220 132" ${s}><rect x="28" y="18" width="164" height="92" stroke-width="2.2"/><line x1="36" y1="26" x2="184" y2="102" stroke-width="1.6" stroke-dasharray="5 3"/><line x1="184" y1="26" x2="36" y2="102" stroke-width="1.6" stroke-dasharray="5 3"/></svg>`;
  }
  if (type === 'figure8_fastener') {
    return `<svg viewBox="0 0 220 132" ${s}><polygon points="14,88 110,58 206,88 110,118" fill="#FFF" stroke-width="1.8"/></svg>`;
  }
  return `<svg viewBox="0 0 220 132" ${s}><polygon points="36,92 70,46 150,46 184,92" fill="#FFF" stroke-width="2"/></svg>`;
}

function mmRulerSvg(): string {
  return `<svg viewBox="0 0 600 34" style="width:100%;height:32px" fill="none" stroke="#171717"><line x1="10" y1="8" x2="590" y2="8" stroke-width="1.5"/></svg>`;
}

export function renderTalasManualHtml(manual: TalasManualInput, options: EngineOptions = {}): string {
  const opts: Required<EngineOptions> = {
    style: options.style ?? 'ikea_line',
    calloutSize: options.calloutSize ?? 'xl',
    orientation: options.orientation ?? 'portrait',
  };
  const brand = manual.brandName || 'TALAŞ';
  const totalPages = 4 + manual.steps.length;
  const pageW = opts.orientation === 'landscape' ? '297mm' : '210mm';
  const pageH = opts.orientation === 'landscape' ? '210mm' : '297mm';

  const footer = (n: number) =>
    `<div class="ft"><span>${esc(manual.sku)} · ${esc(manual.name)}</span><strong>${n} / ${totalPages}</strong><span>${esc(brand)} · Montaj Kılavuzu</span></div>`;

  const p1 = `<section class="sheet">
    <div class="cover-hd">
      <div>
        <div class="meta">${esc(manual.sku)} · ${esc(manual.material)} · ${manual.widthMm} × ${manual.depthMm} × ${manual.heightMm} mm</div>
        <h1>${esc(manual.name)}</h1>
        ${manual.subtitle ? `<p class="sub">${esc(manual.subtitle)}</p>` : ''}
      </div>
      <div class="brand-box"><div>${esc(brand)}</div><small>Tasarım &amp; Montaj</small></div>
    </div>
    <div class="hero">${renderIsometricSvg(manual, 'cover', opts)}</div>
    <div class="kpis">
      <div><small>Tahmini Süre</small><strong>${manual.assemblyMinutes} dk</strong></div>
      <div><small>Kurulum</small><strong>${manual.personsRequired} kişi</strong></div>
      <div><small>Ahşap Parça</small><strong>${manual.parts.length} adet</strong></div>
      <div><small>Toplam</small><strong>${manual.steps.length} adım · ${totalPages} sayfa</strong></div>
    </div>
    ${footer(1)}
  </section>`;

  const p2 = `<section class="sheet">
    <div class="meta">Bölüm 01 · Hazırlık ve Cihazlar</div>
    <h2>Montaja Başlamadan Önce ve Gerekli Araçlar</h2>
    <div class="grid3">${manual.tools
      .map(
        (t) =>
          `<div class="card"><div class="ico">${toolSvg(t)}</div><strong>${esc(TOOL_META[t].name)}</strong><small>${esc(TOOL_META[t].spec)}</small></div>`
      )
      .join('')}</div>
    <div class="two-col">
      <div class="box"><strong>Kurulum Kontrol Listesi</strong><ol>${manual.prepChecklist.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></div>
      <div class="warn"><strong>Kritik Güvenlik ve Ahşap Uyarısı</strong><p>${esc(manual.safetyWarning)}</p></div>
    </div>
    ${footer(2)}
  </section>`;

  const p3 = `<section class="sheet">
    <div class="meta">Bölüm 02 · Donanım Envanteri</div>
    <h2>Bağlantı Elemanları</h2>
    <div class="grid3">${manual.hardware
      .map((h) => {
        const m = HARDWARE_META[h.id];
        return `<div class="card"><div class="hw-top"><span class="qty">${h.qty}×</span><span class="code">${esc(h.customCode || m.code)}</span></div><div class="ico">${hardwareSvg(h.id)}</div><strong>${esc(m.name)}</strong><small>${esc(m.spec)}</small></div>`;
      })
      .join('')}</div>
    <div class="ruler"><div class="meta">1:1 Vida ve Kavela Boy Kontrol Cetveli (0–100 mm)</div>${mmRulerSvg()}</div>
    ${footer(3)}
  </section>`;

  const p4 = `<section class="sheet">
    <div class="meta">Bölüm 03 · Patlatılmış Teknik Şema</div>
    <h2>Parçalar ve Numara Eşleştirme</h2>
    <div class="exp-svg">${renderIsometricSvg(manual, 'exploded', opts)}</div>
    <div class="parts-tbl">${manual.parts
      .map(
        (p) =>
          `<div class="p-row"><span class="num">${p.id}</span><span class="code">${esc(p.code)}</span><span class="nm">${esc(p.name)}</span><span class="dim">${p.lengthMm}×${p.widthMm}×${p.thicknessMm}</span></div>`
      )
      .join('')}</div>
    ${footer(4)}
  </section>`;

  const stepPages = manual.steps
    .map((s, idx) => {
      const focusParts = manual.parts.filter((p) => s.focusPartIds.includes(p.id));
      return `<section class="sheet">
        <div class="step-hd">
          <div class="step-no">${s.stepNumber}</div>
          <div class="step-txt"><h2>${esc(s.title)}</h2><p>${esc(s.instruction)}</p></div>
        </div>
        <div class="step-svg">${renderIsometricSvg(manual, 'step', opts, s)}</div>
        <div class="step-btm">
          ${s.loupeType && s.loupeType !== 'none' ? `<div class="loupe"><div class="loupe-hd"><span>DETAY</span><span>${esc(s.loupeLabel || '')}</span></div>${loupeSvg(s.loupeType)}</div>` : ''}
          <div class="box"><strong>Bu Adımdaki Parçalar</strong>${focusParts
            .map(
              (p) =>
                `<div class="p-row"><span class="num">${p.id}</span><span class="code">${esc(p.code)}</span><span class="nm">${esc(p.name)}</span><span class="dim">${p.lengthMm}×${p.widthMm}</span></div>`
            )
            .join('')}${s.safetyNote ? `<div class="note">${esc(s.safetyNote)}</div>` : ''}</div>
        </div>
        ${footer(5 + idx)}
      </section>`;
    })
    .join('\n');

  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"/>
<title>${esc(manual.sku)} · ${esc(manual.name)}</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@500;700&family=Outfit:wght@700;800&display=swap" rel="stylesheet"/>
<style>
@page{size:A4 ${opts.orientation};margin:0}
*{box-sizing:border-box}body{margin:0;background:#E5E5E2;font-family:'DM Sans',sans-serif;color:#171717;display:flex;flex-direction:column;align-items:center;gap:18px;padding:18px 0}
.sheet{width:${pageW};height:${pageH};background:#FFF;padding:12mm;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,.1)}
@media print{body{background:#FFF;padding:0;gap:0;display:block}.sheet{box-shadow:none;page-break-after:always;break-after:page}.sheet:last-child{page-break-after:auto}}
.print-hint{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);background:#171717;color:#fff;padding:8px 14px;border-radius:8px;font-size:12px;z-index:9}
@media print{.print-hint{display:none}}
h1{font-family:'Outfit',sans-serif;font-size:38px;margin:4px 0 6px;line-height:1.05}
h2{font-family:'Outfit',sans-serif;font-size:21px;margin:0 0 8px}
.meta{font-family:'JetBrains Mono',monospace;font-size:11px;color:#525252}
.sub{font-size:13px;color:#525252;margin:0}
.cover-hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #E5E5E5;padding-bottom:14px}
.brand-box{border:2px solid #171717;padding:8px 14px;text-align:center;font-family:'Outfit',sans-serif;font-weight:800;font-size:20px;letter-spacing:.14em}.brand-box small{display:block;font-size:9px;letter-spacing:.04em;font-weight:500}
.hero{flex:1;min-height:0;padding:8px 0}.kpis{display:grid;grid-template-columns:repeat(4,1fr);border:1.5px solid #171717;margin-bottom:10px}.kpis>div{padding:10px 12px;border-right:1px solid #171717}.kpis>div:last-child{border-right:none}.kpis small{display:block;font-size:10px;color:#666}.kpis strong{font-family:'Outfit',sans-serif;font-size:15px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0}.card{border:1px solid #D4D4D4;border-radius:6px;padding:10px;text-align:center;display:flex;flex-direction:column;gap:4px}.card .ico{height:68px}.card .ico svg{height:100%;width:100%}.card strong{font-size:11.5px}.card small{font-size:10px;color:#525252;font-family:'JetBrains Mono',monospace}
.hw-top{display:flex;justify-content:space-between;align-items:baseline}.qty{font-family:'Outfit',sans-serif;font-size:22px;font-weight:800}.code{font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:700;color:#404040}
.two-col{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;margin-top:auto}.box{border:1px solid #E5E5E5;border-radius:6px;padding:10px;background:#FAFAFA;font-size:11px}.box ol{margin:6px 0 0;padding-left:16px;line-height:1.5}.warn{border:1.8px solid #171717;border-radius:6px;padding:10px;font-size:11px}.warn p{margin:6px 0 0;line-height:1.5}
.ruler{margin-top:auto;border-top:1.5px solid #171717;padding-top:8px}
.exp-svg{height:56%;border:1px solid #E5E5E5;border-radius:6px;margin-bottom:10px}.parts-tbl{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;font-size:11px}
.p-row{display:flex;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #EFEFEF}.num{width:20px;height:20px;border-radius:50%;background:#171717;color:#FFF;font-family:'Outfit',sans-serif;font-weight:800;font-size:11px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}.nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dim{font-family:'JetBrains Mono',monospace;font-size:10px;color:#525252}
.step-hd{display:flex;align-items:flex-start;gap:14px;border-bottom:1px solid #E5E5E5;padding-bottom:10px;margin-bottom:10px}.step-no{font-family:'Outfit',sans-serif;font-size:50px;font-weight:800;line-height:.88}.step-txt{flex:1}.step-txt p{margin:0;font-size:12px;color:#404040;line-height:1.45}
.step-svg{flex:1;min-height:0;border:1px solid #E5E5E5;border-radius:6px;margin-bottom:10px}
.step-btm{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:stretch}.loupe{border:1.6px solid #171717;border-radius:8px;overflow:hidden}.loupe-hd{display:flex;justify-content:space-between;padding:4px 8px;background:#F5F5F5;border-bottom:1px solid #E5E5E5;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700}.note{margin-top:8px;padding:6px 8px;border:1.5px solid #171717;border-radius:4px;font-weight:700;font-size:10.5px}
.ft{margin-top:auto;padding-top:8px;border-top:1px solid #E5E5E5;display:flex;justify-content:space-between;font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#525252}
</style></head><body>
<div class="print-hint">PDF için: Ctrl+P (Yazdır) → «PDF olarak kaydet»</div>
${p1}${p2}${p3}${p4}${stepPages}</body></html>`;
}