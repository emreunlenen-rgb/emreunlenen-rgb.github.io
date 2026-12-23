import type {AssemblyStepDef, PartInstance} from './types';

export function topologicalOrder(instances: PartInstance[]): {order: string[]; cyclic: boolean} {
  const ids = new Set(instances.map((i) => i.id));
  const visited = new Set<string>();
  const stack = new Set<string>();
  const order: string[] = [];

  const visit = (id: string): boolean => {
    if (stack.has(id)) return false;
    if (visited.has(id)) return true;
    stack.add(id);
    const node = instances.find((i) => i.id === id);
    if (node) {
      for (const dep of node.dependencies) {
        if (ids.has(dep) && !visit(dep)) return false;
      }
    }
    stack.delete(id);
    visited.add(id);
    order.push(id);
    return true;
  };

  for (const inst of instances) {
    if (!visit(inst.id)) return {order: [], cyclic: true};
  }
  return {order, cyclic: false};
}

export function buildMasaStepDefs(modelSteps: string[], instances: PartInstance[]): AssemblyStepDef[] {
  const cam = (x: number, y: number, z: number, dist: number, az = 0.62, el = 0.38) => ({
    target: {x, y, z},
    distMm: dist,
    azimuth: az,
    elevation: el,
  });

  const stepParts = (idx: number) =>
    instances.filter((i) => i.appearsInStep <= idx).map((i) => i.id);
  const highlight = (idx: number) => instances.filter((i) => i.appearsInStep === idx).map((i) => i.id);

  const defs: AssemblyStepDef[] = [
    {
      index: 0,
      title: 'Tamamlanmış ürün',
      summary: 'Montaj öncesi genel görünüm ve parça listesi.',
      partIds: instances.map((i) => i.id),
      toolIds: [],
      camera: cam(0, 400, 0, 2200),
      highlightPartIds: [],
    },
    {
      index: 1,
      title: 'Kesim ve hazırlık',
      summary: modelSteps[0] || 'Parça kesimlerini doğrula.',
      partIds: instances.map((i) => i.id),
      toolIds: ['testere', 'gonye', 'zımpara'],
      camera: cam(-400, 200, 300, 1800),
      highlightPartIds: [],
    },
    {
      index: 2,
      title: 'Sol yan çerçeve (kuru prova)',
      summary: modelSteps[1] || 'Sol ön/arka ayak + sol kısa kayıt.',
      partIds: stepParts(2),
      toolIds: ['kavela_matkap', 'civi_zimbasi'],
      camera: cam(-600, 350, 0, 1600, 0.9, 0.32),
      highlightPartIds: highlight(2),
    },
    {
      index: 3,
      title: 'Sağ yan çerçeve (kuru prova)',
      summary: 'Sağ ayak çifti ve sağ kısa kayıt.',
      partIds: stepParts(3),
      toolIds: ['kavela_matkap'],
      camera: cam(600, 350, 0, 1600, -0.9, 0.32),
      highlightPartIds: highlight(3),
    },
    {
      index: 4,
      title: 'Ön uzun kayıt',
      summary: modelSteps[2] || 'Ön K01 kaydını tak.',
      partIds: stepParts(4),
      toolIds: ['kavela_matkap', 'bicak'],
      camera: cam(0, 360, -900, 1500, 0, 0.42),
      highlightPartIds: highlight(4),
    },
    {
      index: 5,
      title: 'Arka uzun kayıt + çapraz kontrol',
      summary: 'AC = BD çapraz eşitliği.',
      partIds: stepParts(5),
      toolIds: ['metre', 'gonye'],
      camera: cam(0, 320, 900, 1600, Math.PI, 0.35),
      highlightPartIds: highlight(5),
    },
    {
      index: 6,
      title: '45° köşe takozları',
      summary: modelSteps[3] || 'Dört iç köşe takozunu vidala.',
      partIds: stepParts(6),
      toolIds: ['vida_matkabi', 'gonye'],
      camera: cam(-400, 280, -400, 1400, 0.75, 0.48),
      highlightPartIds: highlight(6),
    },
    {
      index: 7,
      title: 'Çerçeve rijitlik kontrolü',
      summary: 'Yanal rijitlik ve köşe kareliği.',
      partIds: stepParts(6),
      toolIds: ['metre', 'gonye'],
      camera: cam(0, 300, 0, 1700, 0.4, 0.55),
      highlightPartIds: [],
    },
    {
      index: 8,
      title: 'Tabla kuru prova',
      summary: 'Hareket payı ve bağlantı noktaları.',
      partIds: stepParts(8),
      toolIds: ['tabla_baglantisi'],
      camera: cam(0, 520, 0, 1900, 0.5, 0.58),
      highlightPartIds: [],
    },
    {
      index: 9,
      title: 'Tabla montajı',
      summary: modelSteps[4] || 'Tablayı sekiz bağlantı ile sabitle.',
      partIds: stepParts(9),
      toolIds: ['tabla_baglantisi', 'vida_matkabi'],
      camera: cam(0, 550, 0, 1750, 0.48, 0.62),
      highlightPartIds: highlight(9),
    },
    {
      index: 10,
      title: 'Donanım sıkma ve kontrol',
      summary: 'Bağlantıları nihai torka getir.',
      partIds: stepParts(9),
      toolIds: ['vida_matkabi'],
      camera: cam(300, 420, 300, 1650, 0.55, 0.4),
      highlightPartIds: [],
    },
    {
      index: 11,
      title: 'Montaj tamamlandı',
      summary: 'Ürün kullanıma hazır.',
      partIds: stepParts(9),
      toolIds: [],
      camera: cam(0, 450, 0, 2100, 0.52, 0.32),
      highlightPartIds: [],
    },
  ];

  return defs;
}