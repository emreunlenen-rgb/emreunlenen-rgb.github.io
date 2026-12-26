import type {AssemblyProject} from '../types';
import type {ManualPart, ManualStep, PartBox3D, TalasManualInput} from './manualTypes';

/** Ön-sol zemin köşesi (0,0,0); x→sağa, y→arkaya, z→yukarı (mm). */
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

export function buildTm01KuzeyManual(project: AssemblyProject): TalasManualInput | null {
  if (project.furnitureId !== 'kuzey_masa' && project.furnitureCode !== 'TM-01') return null;

  const {w: W, d: D, h: H} = project.dims;
  const topT = project.dims.topT ?? 28;
  const legB = project.dims.legB ?? 55;
  const overhang = project.dims.overhang ?? 45;
  const legH = H - topT;
  const lx = W / 2 - overhang - legB / 2;
  const lz = D / 2 - overhang - legB / 2;
  const railH = 20;
  const railY = legH - railH;
  const k01Len = Math.round(W - 2 * overhang - legB);
  const k02Span = Math.round(2 * lz + legB * 0.15);
  const k02Y0 = D / 2 - lz - legB / 2 + legB;
  const legX = (sign: number) => Math.round(lx * sign + W / 2 - legB / 2);
  const legYpos = (front: boolean) =>
    Math.round(front ? D / 2 - lz - legB / 2 : D / 2 + lz - legB / 2);

  const parts: ManualPart[] = [
    {id: 1, code: 'P01', name: 'Masa tablası', lengthMm: W, widthMm: D, thicknessMm: topT, box: box(0, 0, legH, W, D, topT)},
    {id: 2, code: 'A01', name: 'Ayak (sol ön)', lengthMm: legB, widthMm: legB, thicknessMm: legH, box: box(legX(-1), legYpos(true), 0, legB, legB, legH)},
    {id: 3, code: 'A01', name: 'Ayak (sağ ön)', lengthMm: legB, widthMm: legB, thicknessMm: legH, box: box(legX(1), legYpos(true), 0, legB, legB, legH)},
    {id: 4, code: 'A01', name: 'Ayak (sol arka)', lengthMm: legB, widthMm: legB, thicknessMm: legH, box: box(legX(-1), legYpos(false), 0, legB, legB, legH)},
    {id: 5, code: 'A01', name: 'Ayak (sağ arka)', lengthMm: legB, widthMm: legB, thicknessMm: legH, box: box(legX(1), legYpos(false), 0, legB, legB, legH)},
    {id: 6, code: 'K02', name: 'Kısa kayıt (sol)', lengthMm: k02Span, widthMm: 75, thicknessMm: railH, box: box(legX(-1), k02Y0, railY, 75, k02Span, railH)},
    {id: 7, code: 'K02', name: 'Kısa kayıt (sağ)', lengthMm: k02Span, widthMm: 75, thicknessMm: railH, box: box(legX(1), k02Y0, railY, 75, k02Span, railH)},
    {id: 8, code: 'K01', name: 'Uzun kayıt (ön)', lengthMm: k01Len, widthMm: 75, thicknessMm: railH, box: box(overhang + legB, legYpos(true) - 20, railY, k01Len - 2 * legB, 75, railH)},
    {id: 9, code: 'K01', name: 'Uzun kayıt (arka)', lengthMm: k01Len, widthMm: 75, thicknessMm: railH, box: box(overhang + legB, legYpos(false) - 55, railY, k01Len - 2 * legB, 75, railH)},
    {id: 10, code: 'K03', name: 'Köşe takozu (sol ön)', lengthMm: 66, widthMm: 55, thicknessMm: 24, box: box(legX(-1) + 8, legYpos(true) + 8, railY - 4, 66, 55, 24, true)},
    {id: 11, code: 'K03', name: 'Köşe takozu (sağ ön)', lengthMm: 66, widthMm: 55, thicknessMm: 24, box: box(legX(1) - 74, legYpos(true) + 8, railY - 4, 66, 55, 24, true)},
    {id: 12, code: 'K03', name: 'Köşe takozu (sol arka)', lengthMm: 66, widthMm: 55, thicknessMm: 24, box: box(legX(-1) + 8, legYpos(false) - 63, railY - 4, 66, 55, 24, true)},
    {id: 13, code: 'K03', name: 'Köşe takozu (sağ arka)', lengthMm: 66, widthMm: 55, thicknessMm: 24, box: box(legX(1) - 74, legYpos(false) - 63, railY - 4, 66, 55, 24, true)},
  ];

  const steps: ManualStep[] = [
    {
      stepNumber: 1,
      title: 'Sol yan çerçeve (kuru prova)',
      instruction: project.source.steps[1] ?? 'Sol ön ve sol arka ayağı kısa kayıt (K02) ile kavela deliklerinden hizala.',
      visiblePartIds: [2, 4, 6],
      focusPartIds: [2, 4, 6],
      hardwareUsed: [{id: 'dowel_8x40', qty: 8}],
      toolsUsed: ['dowel_drill_8mm', 'rubber_mallet', 'square_ruler'],
      loupeType: 'dowel_joint',
      loupeLabel: 'Ø8 delik hizası',
    },
    {
      stepNumber: 2,
      title: 'Sağ yan çerçeve (kuru prova)',
      instruction: project.source.steps[2] ?? 'Sağ ayak çiftini ve sağ kısa kaydı birleştir.',
      visiblePartIds: [2, 3, 4, 5, 6, 7],
      focusPartIds: [3, 5, 7],
      hardwareUsed: [{id: 'dowel_8x40', qty: 8}],
      toolsUsed: ['dowel_drill_8mm', 'rubber_mallet'],
      loupeType: 'dowel_joint',
      loupeLabel: 'Kavela oturumu',
    },
    {
      stepNumber: 3,
      title: 'Ön uzun kayıt',
      instruction: project.source.steps[3] ?? 'Ön K01 kaydını iki yan çerçeveye bağla.',
      visiblePartIds: [2, 3, 4, 5, 6, 7, 8],
      focusPartIds: [8],
      hardwareUsed: [{id: 'dowel_8x40', qty: 8}, {id: 'wood_glue', qty: 1}],
      toolsUsed: ['dowel_drill_8mm', 'bar_clamp'],
      loupeType: 'none',
    },
    {
      stepNumber: 4,
      title: 'Arka uzun kayıt + çapraz',
      instruction: 'Arka K01 kaydını tak. Şerit metre ile AC ve BD çaprazlarının eşit olduğunu doğrula.',
      visiblePartIds: [2, 3, 4, 5, 6, 7, 8, 9],
      focusPartIds: [9],
      showDiagonals: true,
      toolsUsed: ['tape_measure', 'square_ruler'],
      loupeType: 'diagonal_check',
      loupeLabel: 'AC = BD',
    },
    {
      stepNumber: 5,
      title: '45° köşe takozları',
      instruction: project.source.steps[4] ?? 'Dört K03 takozunu iç köşelere vidala.',
      visiblePartIds: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      focusPartIds: [10, 11, 12, 13],
      hardwareUsed: [{id: 'screw_45x50', qty: 16}],
      toolsUsed: ['cordless_drill', 'phillips_ph2'],
      loupeType: 'corner_brace_screw',
      loupeLabel: '45° takoz',
    },
    {
      stepNumber: 6,
      title: 'Tabla kuru prova',
      instruction: 'Tablayı çerçevenin üzerine koy; sekiz bağlantı noktalarını işaretle (tutkalsız).',
      visiblePartIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      focusPartIds: [1],
      upsideDown: true,
      toolsUsed: ['forstner_bit_18mm'],
      loupeType: 'figure8_fastener',
      loupeLabel: '45 mm taşma',
    },
    {
      stepNumber: 7,
      title: 'Tabla montajı',
      instruction: project.source.steps[5] ?? 'Sekiz tabla bağlantısı ve vidalarla tablayı sabitle.',
      visiblePartIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      focusPartIds: [1],
      hardwareUsed: [{id: 'figure8_fastener', qty: 8}, {id: 'screw_35x16', qty: 8}],
      toolsUsed: ['forstner_bit_18mm', 'phillips_ph2'],
      loupeType: 'figure8_fastener',
      loupeLabel: 'B-0800 montaj',
    },
  ];

  const src = project.source;
  return {
    sku: project.furnitureCode,
    name: project.name,
    subtitle: src.subtitle,
    brandName: 'TALAŞ',
    material: src.wood,
    widthMm: W,
    depthMm: D,
    heightMm: H,
    assemblyMinutes: 75,
    personsRequired: 2,
    safetyWarning: project.safety || 'Tutkal kururken havalandırma sağlayın. Tablo ters çevrilirken iki kişi kullanın.',
    prepChecklist: src.steps.slice(0, 4).length ? src.steps.slice(0, 4) : ['Kesim ölçülerini doğrula.', 'Kavela deliklerini derinlik stoperiyle aç.', 'Zemin düz ve temiz olsun.'],
    parts,
    hardware: [
      {id: 'dowel_8x40', qty: 24},
      {id: 'screw_45x50', qty: 16},
      {id: 'figure8_fastener', qty: 8},
      {id: 'screw_35x16', qty: 8},
      {id: 'wood_glue', qty: 1},
    ],
    tools: [
      'dowel_drill_8mm',
      'square_ruler',
      'tape_measure',
      'rubber_mallet',
      'phillips_ph2',
      'cordless_drill',
      'forstner_bit_18mm',
      'bar_clamp',
    ],
    steps,
  };
}