import type {AssemblyProject, PartInstance} from '../types';
import {enumerateNumberedInstances} from '../partNumbering';
import {buildTk01CevizKanepeManual} from './tk01CevizKanepeManual';
import {buildTm01KuzeyManual} from './tm01KuzeyManual';
import type {
  HardwareId,
  LoupeType,
  ManualPart,
  ManualStep,
  TalasManualInput,
  ToolId,
} from './manualTypes';

const INST_ID_TO_NUM = new Map<string, number>();

function mapTool(line: string): ToolId {
  if (/kavela|8\s*mm/i.test(line)) return 'dowel_drill_8mm';
  if (/gönye/i.test(line)) return 'square_ruler';
  if (/metre/i.test(line)) return 'tape_measure';
  if (/tokmak|çekiç/i.test(line)) return 'rubber_mallet';
  if (/sekiz|tabla bağlantı/i.test(line)) return 'forstner_bit_18mm';
  if (/vidalama|matkap/i.test(line)) return 'cordless_drill';
  return 'phillips_ph2';
}

function parseQty(text: string): number {
  const m = text.match(/(\d+)\s*×/);
  return m ? Number(m[1]) : 1;
}

function mapHardwareLine(line: string): {id: HardwareId; qty: number} | null {
  const qty = parseQty(line);
  if (/Ø8\s*×\s*40|8\s*×\s*40|kavela/i.test(line)) return {id: 'dowel_8x40', qty};
  if (/4[,.]5\s*×\s*50|45\s*×\s*50/i.test(line)) return {id: 'screw_45x50', qty};
  if (/sekiz|8\s*biçim|figure/i.test(line)) return {id: 'figure8_fastener', qty};
  if (/3[,.]5\s*×\s*16/i.test(line)) return {id: 'screw_35x16', qty};
  if (/keçe|ped/i.test(line)) return {id: 'felt_pad', qty};
  if (/tutkal/i.test(line)) return {id: 'wood_glue', qty};
  return null;
}

function instanceToBox(inst: PartInstance, W: number, D: number) {
  const s = inst.size;
  const cx = inst.position.x + W / 2;
  const cy = inst.position.z + D / 2;
  return {
    x: cx - s.x / 2,
    y: cy - s.z / 2,
    z: inst.position.y - s.y / 2,
    dx: s.x,
    dy: s.z,
    dz: s.y,
    isBrace: inst.partCode === 'K03',
  };
}

export function projectToTalasManual(project: AssemblyProject): TalasManualInput | null {
  const curated = buildTm01KuzeyManual(project);
  if (curated) return curated;

  const tk01 = buildTk01CevizKanepeManual(project.source);
  if (tk01 && (project.furnitureId === 'ceviz_kanepe' || project.furnitureCode === 'TK-01')) {
    return tk01;
  }

  if (!project.instances.length) return null;

  INST_ID_TO_NUM.clear();
  const numbered = enumerateNumberedInstances(project);
  numbered.forEach(({instance, number}) => INST_ID_TO_NUM.set(instance.id, number));

  const parts: ManualPart[] = numbered.map(({instance, number}) => ({
    id: number,
    code: instance.partCode,
    name: instance.label,
    lengthMm: Math.round(instance.size.x),
    widthMm: Math.round(instance.size.z),
    thicknessMm: Math.round(instance.size.y),
    box: instanceToBox(instance, project.dims.w, project.dims.d),
  }));

  const hardwareMap = new Map<HardwareId, number>();
  for (const line of project.hardware) {
    const hit = mapHardwareLine(line);
    if (hit) hardwareMap.set(hit.id, (hardwareMap.get(hit.id) ?? 0) + hit.qty);
  }
  if (!hardwareMap.has('dowel_8x40') && /kavela/i.test(project.source.joinery)) {
    hardwareMap.set('dowel_8x40', 24);
  }
  if (!hardwareMap.has('screw_45x50') && /takoz|45/i.test(project.source.joinery)) {
    hardwareMap.set('screw_45x50', 16);
  }
  if (!hardwareMap.has('figure8_fastener')) {
    hardwareMap.set('figure8_fastener', 8);
  }

  const tools: ToolId[] = [...new Set(project.tools.map(mapTool))];
  if (tools.length === 0) tools.push('square_ruler', 'tape_measure');

  const prep = project.source.steps.slice(0, 3).filter(Boolean);
  const prepChecklist =
    prep.length > 0
      ? prep
      : [
          'Tüm parça ölçülerini kesim listesiyle karşılaştır.',
          'Kavela deliklerini derinlik stoperiyle aç.',
          'Kuru provada tutkalsız birleştir.',
        ];

  const assemblySteps = project.steps.filter((s) => s.index >= 2 && s.highlightPartIds.length > 0);
  const steps: ManualStep[] = assemblySteps.map((s, idx) => {
    const visibleNums = project.instances
      .filter((i) => i.appearsInStep <= s.index)
      .map((i) => INST_ID_TO_NUM.get(i.id)!)
      .filter((n) => n > 0);
    const focusNums = s.highlightPartIds
      .map((id) => INST_ID_TO_NUM.get(id)!)
      .filter((n) => n > 0);

    let loupeType: LoupeType = 'none';
    let loupeLabel = '';
    let showDiagonals = false;
    if (/çapraz|AC\s*=\s*BD/i.test(s.summary)) {
      loupeType = 'diagonal_check';
      loupeLabel = 'Çapraz eşitlik';
      showDiagonals = true;
    } else if (s.highlightPartIds.some((id) => id.startsWith('K03'))) {
      loupeType = 'corner_brace_screw';
      loupeLabel = '45° köşe takozu';
    } else if (/tabla|sekiz/i.test(s.title + s.summary)) {
      loupeType = 'figure8_fastener';
      loupeLabel = 'Sekiz bağlantı · 45 mm taşma';
    } else if (s.index <= 3) {
      loupeType = 'dowel_joint';
      loupeLabel = 'Kavela hizası';
    }

    const hardwareUsed: ManualStep['hardwareUsed'] = [];
    if (loupeType === 'dowel_joint') hardwareUsed.push({id: 'dowel_8x40', qty: 4});
    if (loupeType === 'corner_brace_screw') hardwareUsed.push({id: 'screw_45x50', qty: 4});
    if (loupeType === 'figure8_fastener') hardwareUsed.push({id: 'figure8_fastener', qty: 4});

    return {
      stepNumber: idx + 1,
      title: s.title,
      instruction: s.summary,
      visiblePartIds: [...new Set(visibleNums)],
      focusPartIds: focusNums.length ? focusNums : visibleNums.slice(-Math.min(4, visibleNums.length)),
      hardwareUsed: hardwareUsed.length ? hardwareUsed : undefined,
      toolsUsed: tools.slice(0, 3),
      loupeType,
      loupeLabel,
      showDiagonals,
      upsideDown: /tabla/i.test(s.title) && /prova/i.test(s.title),
      safetyNote: s.index === 6 && project.safety ? project.safety.slice(0, 180) : undefined,
    };
  });

  if (steps.length === 0) return null;

  return {
    sku: project.furnitureCode,
    name: project.name,
    subtitle: project.source.subtitle,
    brandName: 'TALAŞ',
    material: project.source.wood,
    widthMm: project.dims.w,
    depthMm: project.dims.d,
    heightMm: project.dims.h,
    assemblyMinutes: Math.max(45, steps.length * 11),
    personsRequired: steps.some((s) => /tabla/i.test(s.title)) ? 2 : 1,
    safetyWarning: project.safety || project.source.steps[0] || 'Kesim ve delme sırasında göz/kulak koruyucu kullanın.',
    prepChecklist,
    parts,
    hardware: [...hardwareMap.entries()].map(([id, qty]) => ({id, qty})),
    tools,
    steps,
  };
}