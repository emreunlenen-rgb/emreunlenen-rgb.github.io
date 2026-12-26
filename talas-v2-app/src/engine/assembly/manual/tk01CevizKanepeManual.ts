import type {FurnitureModel} from '../../../data/furnitureCatalog';
import type {ManualPart, ManualStep, PartBox3D, TalasManualInput, ToolId} from './manualTypes';

function box(
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  isBrace?: boolean
): PartBox3D {
  return {x, y, z, dx, dy, dz, isBrace};
}

/** TK-01 · 2240×880×760 mm — ön-sol-alt köşe (0,0,0); x sağa, y arkaya, z yukarı. */
export function buildTk01CevizKanepeManual(model: FurnitureModel): TalasManualInput | null {
  if (model.id !== 'ceviz_kanepe' && model.code !== 'TK-01') return null;

  const W = model.dims.w;
  const D = model.dims.d;
  const H = model.dims.h;
  const legH = model.dims.legH ?? 620;
  const seatZ = model.dims.seatH ?? 420;
  const railZ = seatZ - 42;
  const inset = 50;
  const leg = 68;

  const legX = (right: boolean) => (right ? W - inset - leg : inset);
  const legY = (back: boolean) => (back ? D - inset - leg : inset);

  const parts: ManualPart[] = [];
  let pid = 1;
  const push = (p: Omit<ManualPart, 'id'>) => {
    parts.push({...p, id: pid++});
  };

  const cornerLabels = [
    'Köşe dikme (sol ön)',
    'Köşe dikme (sağ ön)',
    'Köşe dikme (sol arka)',
    'Köşe dikme (sağ arka)',
  ];
  cornerLabels.forEach((name, i) => {
    const right = i === 1 || i === 3;
    const back = i >= 2;
    push({
      code: 'A01',
      name,
      lengthMm: 620,
      widthMm: 68,
      thicknessMm: 45,
      box: box(legX(right), legY(back), 0, leg, leg, legH),
    });
  });

  push({
    code: 'A02',
    name: 'Arka orta destek dikmesi & ayağı',
    lengthMm: 620,
    widthMm: 64,
    thicknessMm: 45,
    box: box(W / 2 - 32, legY(true), 0, 64, leg, legH),
  });

  const k01Len = 2150;
  const k01X = (W - k01Len) / 2;
  push({
    code: 'K01',
    name: 'Uzun alt baza kirişi (ön)',
    lengthMm: k01Len,
    widthMm: 75,
    thicknessMm: 38,
    box: box(k01X, 32, railZ, k01Len, 75, 38),
  });
  push({
    code: 'K01',
    name: 'Uzun alt baza kirişi (arka)',
    lengthMm: k01Len,
    widthMm: 75,
    thicknessMm: 38,
    box: box(k01X, D - 107, railZ, k01Len, 75, 38),
  });

  push({
    code: 'K02',
    name: 'Yan alt baza kirişi (sol)',
    lengthMm: 790,
    widthMm: 75,
    thicknessMm: 38,
    box: box(inset, 165, railZ, 75, 790, 38),
  });
  push({
    code: 'K02',
    name: 'Yan alt baza kirişi (sağ)',
    lengthMm: 790,
    widthMm: 75,
    thicknessMm: 38,
    box: box(W - inset - 75, 165, railZ, 75, 790, 38),
  });

  push({
    code: 'K03',
    name: 'Çıkıntılı kolçak çıtası (sol, +45 mm)',
    lengthMm: 890,
    widthMm: 46,
    thicknessMm: 32,
    box: box(-45, 120, seatZ - 6, 46, 890, 32, true),
  });
  push({
    code: 'K03',
    name: 'Çıkıntılı kolçak çıtası (sağ, +45 mm)',
    lengthMm: 890,
    widthMm: 46,
    thicknessMm: 32,
    box: box(W - 1, 120, seatZ - 6, 46, 890, 32, true),
  });

  const slatSpan = 790;
  const slatY = 165;
  for (let i = 0; i < 5; i++) {
    const sx = 180 + i * ((W - 360) / 4);
    push({
      code: 'K05',
      name: `İç oturak taşıyıcı ızgara (${i + 1}/5)`,
      lengthMm: slatSpan,
      widthMm: 55,
      thicknessMm: 28,
      box: box(sx, slatY, railZ + 6, 55, slatSpan, 28),
    });
  }

  const panelW = 1045;
  const panelZ = 140;
  push({
    code: 'P01',
    name: 'Arka sırt paneli (sol yarı)',
    lengthMm: 1045,
    widthMm: 340,
    thicknessMm: 22,
    box: box(120, D - 22, panelZ, panelW, 22, 340),
  });
  push({
    code: 'P01',
    name: 'Arka sırt paneli (sağ yarı)',
    lengthMm: 1045,
    widthMm: 340,
    thicknessMm: 22,
    box: box(W - panelW - 120, D - 22, panelZ, panelW, 22, 340),
  });

  push({
    code: 'K04',
    name: 'Arka üst çerçeve kaydı (sol)',
    lengthMm: 1045,
    widthMm: 42,
    thicknessMm: 32,
    box: box(120, D - 58, H - 72, 1045, 42, 32),
  });
  push({
    code: 'K04',
    name: 'Arka üst çerçeve kaydı (sağ)',
    lengthMm: 1045,
    widthMm: 42,
    thicknessMm: 32,
    box: box(W - 1045 - 120, D - 58, H - 72, 1045, 42, 32),
  });

  const allIds = parts.map((p) => p.id);
  const legs = [1, 2, 3, 4, 5];
  const baseRails = [6, 7, 8, 9];
  const arms = [10, 11];
  const slats = [12, 13, 14, 15, 16];
  const back = [17, 18, 19, 20];
  const leftFrame = [1, 3, 8, 10];
  const rightFrame = [2, 4, 9, 11];

  const catalogSteps = model.steps.length ? model.steps : [];

  const steps: ManualStep[] = [
    {
      stepNumber: 1,
      title: 'Plaka kesim ve ölçü doğrulama',
      instruction:
        catalogSteps[0] ??
        'Ham ceviz plakadan 20 ahşap parçayı 3 mm bıçak iziyle ayır; iki düzlemli cetvelde boy × en × kalınlığı doğrula.',
      visiblePartIds: allIds,
      focusPartIds: allIds,
      toolsUsed: ['tape_measure', 'square_ruler'],
      loupeType: 'none',
    },
    {
      stepNumber: 2,
      title: 'Ø10 kavela delikleri',
      instruction:
        catalogSteps[1] ??
        'Baza kirişleri (K01, K02), dikmeler (A01, A02) ve sırt panellerine (P01) karşılıklı Ø10 kavela yuvalarını aç.',
      visiblePartIds: [...legs, ...baseRails, 17, 18],
      focusPartIds: [...legs, ...baseRails],
      hardwareUsed: [{id: 'dowel_10x50', qty: 12}],
      toolsUsed: ['dowel_drill_10mm', 'rubber_mallet'],
      loupeType: 'dowel_joint',
      loupeLabel: 'Ø10 × 50 mm kavela',
    },
    {
      stepNumber: 3,
      title: '5° ayak konikliği · 15° kolçak pahı',
      instruction:
        catalogSteps[2] ??
        'Köşe ayakların alt uçlarına 5° konik form ver; çıkıntılı kolçak çıtalarının (K03) taşan uçlarına 15° pah kes.',
      visiblePartIds: [1, 2, 3, 4, 10, 11],
      focusPartIds: [1, 2, 3, 4, 10, 11],
      toolsUsed: ['square_ruler', 'cordless_drill'],
      loupeType: 'miter_cut_45',
      loupeLabel: '15° uç pah · 5° konik',
    },
    {
      stepNumber: 4,
      title: 'Yan çerçeveler (sol ve sağ)',
      instruction:
        catalogSteps[3] ??
        'Her yanda 2× A01 + K02 + çıkıntılı K03 birleşimini kavela + tutkalsız kuru prova ile kilitle.',
      visiblePartIds: [...leftFrame, ...rightFrame, 6, 7],
      focusPartIds: leftFrame,
      hardwareUsed: [{id: 'dowel_10x50', qty: 12}, {id: 'wood_glue', qty: 1}],
      toolsUsed: ['dowel_drill_10mm', 'rubber_mallet', 'bar_clamp'],
      loupeType: 'dowel_joint',
    },
    {
      stepNumber: 5,
      title: 'Baza ızgarası ve orta ayak',
      instruction:
        catalogSteps[4] ??
        'Ön/arka K01 kirişlerini, 5. orta arka ayağı (A02) ve beş iç taşıyıcı ızgarayı (K05) birleştir; çapraz ölçümle kareliği doğrula.',
      visiblePartIds: [...legs, ...baseRails, ...slats, ...arms],
      focusPartIds: [5, 6, 7, ...slats],
      hardwareUsed: [{id: 'dowel_10x50', qty: 12}, {id: 'screw_m8x80', qty: 4}],
      toolsUsed: ['tape_measure', 'allen_key_4mm', 'bar_clamp'],
      showDiagonals: true,
      loupeType: 'diagonal_check',
      loupeLabel: '2,24 m açıklık · AC = BD',
      safetyNote:
        model.safety?.slice(0, 200) ??
        'A02 orta destek ve K05 ızgarası sarkmayı önlemek için zorunludur.',
    },
    {
      stepNumber: 6,
      title: 'Sırt panelleri · minder',
      instruction:
        catalogSteps[5] ??
        'İki arka P01 panelini ve üst K04 kayıtlarını oturt; zımpara + doğal ceviz yağı sonrası bej keten minderleri yerleştir.',
      visiblePartIds: allIds,
      focusPartIds: back,
      hardwareUsed: [{id: 'dowel_10x50', qty: 8}, {id: 'corner_bracket', qty: 4}],
      toolsUsed: ['cordless_drill', 'phillips_ph2'],
      loupeType: 'none',
    },
  ];

  const tools: ToolId[] = [
    'tape_measure',
    'square_ruler',
    'dowel_drill_10mm',
    'rubber_mallet',
    'bar_clamp',
    'cordless_drill',
    'allen_key_4mm',
    'phillips_ph2',
  ];

  const prepChecklist = [
    'Masif ceviz plaka · lif yönünü kirişlerle hizala',
    'Keten minder kalıbı (iç açıklık provası)',
    'Ø10 mm kavela ucu · 20–22 mm derinlik stoperi',
    '2 kişi · 2,24 m gövde taşıma / çevirme',
    'Zımpara 120→220 · doğal yağ bitiş',
  ];

  const designBullets = [
    model.subtitle ?? 'Açık ceviz iskelet · çıkıntılı kolçak · çift sırt paneli',
    model.keyAngle ?? 'Ayak 5° konik · kolçak ucu 15° pah',
    model.joinery ?? 'Ø10×50 kavela + M8 köşe bağlantısı',
    `Oturma yüksekliği hedefi: ${seatZ} mm · ayak: ${legH} mm`,
    'Minderler ahşap iskelete vidalanmaz; keten kılıf + sünger üreticinizin ölçüsüyle üretilir.',
  ];

  return {
    sku: model.code,
    name: model.name,
    subtitle: model.subtitle,
    brandName: 'TALAŞ',
    material: model.wood,
    widthMm: W,
    depthMm: D,
    heightMm: H,
    assemblyMinutes: 320,
    personsRequired: 2,
    safetyWarning:
      model.safety ||
      '2,24 m açıklıkta orta arka destek (A02) ve iç ızgara (K05) zorunludur. Fotoğraftan ölçüler ön tasarımdır.',
    prepChecklist,
    parts,
    hardware: [
      {id: 'dowel_10x50', qty: 36},
      {id: 'screw_m8x80', qty: 12},
      {id: 'screw_5x50', qty: 20},
      {id: 'corner_bracket', qty: 4},
      {id: 'wood_glue', qty: 1},
    ],
    tools,
    steps,
    guideKind: 'tasarim',
    designBullets,
  };
}