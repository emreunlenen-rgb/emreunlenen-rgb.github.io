import {FURNITURE_CATALOG, type FurnitureModel} from '../../data/furnitureCatalog';
import {buildMasaStepDefs, topologicalOrder} from './dag';
import {inferJoineryFromBaglanti} from './joinery';
import {buildRectMasaInstances} from './layoutMasaRect';
import type {AssemblyProject, FastenerRef} from './types';

export const ASSEMBLY_ENGINE_VERSION = '2026.12.24';

const MASA_RECT_IDS = ['P01', 'A01', 'K01', 'K02', 'K03'];

export function getFurnitureModelById(id: string): FurnitureModel | undefined {
  return FURNITURE_CATALOG.find((f) => f.id === id || f.code === id);
}

export function canBuildRectMasa(model: FurnitureModel): boolean {
  if (model.category !== 'masa') return false;
  const codes = new Set(model.parts.map((p) => p.kod));
  return MASA_RECT_IDS.every((c) => codes.has(c));
}

function defaultTools(model: FurnitureModel): string[] {
  const tools = new Set<string>();
  if (/kavela/i.test(model.joinery)) tools.add('8 mm kavela matkabı / yatay freze');
  if (/vida|cıvata/i.test(model.joinery)) tools.add('Akülü vidalama');
  tools.add('Gönye + şerit metre');
  tools.add('Çekiç / tokmak (kuru prova)');
  if (model.parts.some((p) => /tabla/i.test(p.baglanti))) {
    tools.add('Sekiz tabla bağlantısı aparatı');
  }
  return [...tools];
}

function buildFasteners(model: FurnitureModel, instances: ReturnType<typeof buildRectMasaInstances>): FastenerRef[] {
  const refs: FastenerRef[] = [];
  model.hardware.forEach((h, i) => {
    refs.push({
      id: `HW-${i + 1}`,
      kind: inferJoineryFromBaglanti(h),
      description: h,
      hostPartId: instances[0]?.id || 'P01',
      verified: true,
    });
  });
  instances.forEach((inst) => {
    const kind = inferJoineryFromBaglanti(inst.connectionNote);
    if (kind === 'unknown' && inst.connectionNote) {
      refs.push({
        id: `CN-${inst.id}`,
        kind,
        description: inst.connectionNote,
        hostPartId: inst.id,
        verified: false,
      });
    }
  });
  return refs;
}

export function buildAssemblyProject(furnitureId: string, dimsOverride?: Partial<FurnitureModel['dims']>): AssemblyProject | null {
  const base = getFurnitureModelById(furnitureId);
  if (!base) return null;
  const model: FurnitureModel = dimsOverride
    ? {...base, dims: {...base.dims, ...dimsOverride}}
    : base;

  if (!canBuildRectMasa(model)) {
    return null;
  }

  const instances = buildRectMasaInstances(model);
  const topo = topologicalOrder(instances);
  const steps = buildMasaStepDefs(model.steps, instances);
  const messages: string[] = [];
  if (topo.cyclic) messages.push('Döngüsel montaj bağımlılığı tespit edildi.');
  if (instances.some((i) => i.validation === 'missing_data')) {
    messages.push('Bazı parçalarda bağlantı verisi eksik (doğrulama gerekli).');
  }
  if (model.id === 'kuzey_masa') {
    const partCount = model.parts.reduce((s, p) => s + p.adet, 0);
    if (partCount !== 13) {
      messages.push(`TM-01 parça adedi beklenen 13, kayıtta ${partCount}.`);
    }
  }
  const laidOut = new Set(MASA_RECT_IDS);
  const extraTypes = model.parts.filter((p) => !laidOut.has(p.kod));
  if (extraTypes.length) {
    messages.push(
      `Düzen motoru henüz şu parça tiplerini 3B'de ayrı göstermiyor: ${extraTypes.map((p) => p.kod).join(', ')} (manuel doğrulama).`
    );
  }

  return {
    schemaVersion: 1,
    furnitureId: model.id,
    furnitureCode: model.code,
    name: model.name,
    projectVersion: ASSEMBLY_ENGINE_VERSION,
    units: 'mm',
    source: model,
    dims: model.dims,
    instances,
    steps,
    tools: defaultTools(model),
    hardware: model.hardware,
    fasteners: buildFasteners(model, instances),
    safety: model.safety || model.steps[0] || '',
    validation: {
      ok: !topo.cyclic && messages.length === 0,
      messages,
      cyclicDependency: topo.cyclic,
    },
    generatedAt: new Date().toISOString(),
  };
}

export function rebuildProjectDims(project: AssemblyProject, dims: Partial<FurnitureModel['dims']>): AssemblyProject | null {
  return buildAssemblyProject(project.furnitureId, {...project.dims, ...dims});
}