import type {AssemblyProject, PartInstance} from './types';

export interface NumberedInstance {
  instance: PartInstance;
  number: number;
}

/** BOM sırasına göre fiziksel parça numarası (IKEA plaka stili 1…n). */
export function enumerateNumberedInstances(project: AssemblyProject): NumberedInstance[] {
  const out: NumberedInstance[] = [];
  let n = 1;
  for (const partType of project.source.parts) {
    const insts = project.instances.filter((i) => i.partCode === partType.kod);
    for (const inst of insts) {
      out.push({instance: inst, number: n++});
    }
  }
  return out;
}

export function instanceNumber(project: AssemblyProject, instanceId: string): number {
  const hit = enumerateNumberedInstances(project).find((e) => e.instance.id === instanceId);
  return hit?.number ?? 0;
}

export function formatInstanceDimsMm(inst: PartInstance): string {
  const x = Math.round(inst.size.x);
  const y = Math.round(inst.size.y);
  const z = Math.round(inst.size.z);
  return `${x} × ${y} × ${z} mm`;
}

export function formatProductDims(project: AssemblyProject): string {
  const {w, d, h} = project.dims;
  return `${w} × ${d} × ${h} mm`;
}