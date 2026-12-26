import type {EngineOptions, ManualStep, TalasManualInput} from './manualTypes';

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

interface RenderBox {
  partId: number;
  code: string;
  label: string;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  isBrace?: boolean;
  isFocus: boolean;
}

function projectIso(x: number, y: number, z: number) {
  return {u: (x - y) * COS30, v: (x + y) * SIN30 - z};
}

/** Döngüsüz derinlik sıralaması (+1,+1,+1 kamera). */
function sortBoxesBackToFront(boxes: RenderBox[]): RenderBox[] {
  const n = boxes.length;
  const eps = 0.5;
  const adj: number[][] = Array.from({length: n}, () => []);
  const inDeg = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const aBehindB = a.x + a.dx <= b.x + eps || a.y + a.dy <= b.y + eps || a.z + a.dz <= b.z + eps;
      const bBehindA = b.x + b.dx <= a.x + eps || b.y + b.dy <= a.y + eps || b.z + b.dz <= a.z + eps;
      if (aBehindB && !bBehindA) {
        adj[i].push(j);
        inDeg[j]++;
      } else if (bBehindA && !aBehindB) {
        adj[j].push(i);
        inDeg[i]++;
      }
    }
  }

  const queue: number[] = [];
  for (let i = 0; i < n; i++) if (inDeg[i] === 0) queue.push(i);
  const sorted: RenderBox[] = [];
  const visited = new Set<number>();
  const depth = (b: RenderBox) => b.x + b.dx / 2 + b.y + b.dy / 2 + b.z + b.dz / 2;

  while (queue.length > 0) {
    queue.sort((ia, ib) => depth(boxes[ia]) - depth(boxes[ib]));
    const curr = queue.shift()!;
    visited.add(curr);
    sorted.push(boxes[curr]);
    for (const next of adj[curr]) {
      inDeg[next]--;
      if (inDeg[next] === 0) queue.push(next);
    }
  }
  if (sorted.length < n) {
    sorted.push(...boxes.filter((_, idx) => !visited.has(idx)).sort((a, b) => depth(a) - depth(b)));
  }
  return sorted;
}

export function renderIsometricSvg(
  manual: TalasManualInput,
  mode: 'cover' | 'exploded' | 'step',
  opts: Required<EngineOptions>,
  step?: ManualStep
): string {
  const W = manual.widthMm;
  const D = manual.depthMm;
  const H = manual.heightMm;
  const isExploded = mode === 'exploded';
  const showCallouts = mode !== 'cover';
  const badgeR = opts.calloutSize === 'xxl' ? 19 : opts.calloutSize === 'xl' ? 16 : 13.5;
  const badgeFont = opts.calloutSize === 'xxl' ? 17 : opts.calloutSize === 'xl' ? 14.5 : 12.5;

  const visibleSet = new Set(step ? step.visiblePartIds : manual.parts.map((p) => p.id));
  const focusSet = new Set(step ? step.focusPartIds : manual.parts.map((p) => p.id));

  let boxes: RenderBox[] = manual.parts
    .filter((p) => mode !== 'step' || visibleSet.has(p.id))
    .map((p) => {
      const b = p.box;
      let ox = 0;
      let oy = 0;
      let oz = 0;
      if (isExploded) {
        ox = (b.x + b.dx / 2 - W / 2) * 0.32;
        oy = (b.y + b.dy / 2 - D / 2) * 0.32;
        oz = (b.z + b.dz / 2 - H / 2) * 0.48;
      }
      return {
        partId: p.id,
        code: p.code,
        label: p.name,
        x: b.x + ox,
        y: b.y + oy,
        z: b.z + oz,
        dx: b.dx,
        dy: b.dy,
        dz: b.dz,
        isBrace: b.isBrace,
        isFocus: mode !== 'step' || focusSet.has(p.id),
      };
    });

  if (step?.upsideDown) {
    boxes = boxes.map((b) => ({...b, z: H - (b.z + b.dz)}));
  }

  const sorted = sortBoxesBackToFront(boxes);
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  const expand = (x: number, y: number, z: number) => {
    const p = projectIso(x, y, z);
    if (p.u < minU) minU = p.u;
    if (p.u > maxU) maxU = p.u;
    if (p.v < minV) minV = p.v;
    if (p.v > maxV) maxV = p.v;
  };
  sorted.forEach((b) => {
    for (const dx of [0, b.dx]) {
      for (const dy of [0, b.dy]) {
        for (const dz of [0, b.dz]) {
          expand(b.x + dx, b.y + dy, b.z + dz);
        }
      }
    }
  });

  const canvasW = 720;
  const canvasH = 500;
  const padX = showCallouts ? 112 : 56;
  const padY = mode === 'cover' ? 62 : 44;
  const scale = Math.min(
    (canvasW - 2 * padX) / Math.max(100, maxU - minU),
    (canvasH - 2 * padY) / Math.max(100, maxV - minV)
  );
  const offX = canvasW / 2 - ((minU + maxU) / 2) * scale;
  const offY = canvasH / 2 - ((minV + maxV) / 2) * scale;
  const toSvg = (x: number, y: number, z: number) => {
    const p = projectIso(x, y, z);
    return {x: p.u * scale + offX, y: p.v * scale + offY};
  };

  let svgParts = '';

  const lineArt = opts.style === 'ikea_line';

  for (const b of sorted) {
    const ctx = mode === 'step' && !b.isFocus;
    const stroke = ctx ? '#A3A3A3' : '#0A0A0A';
    const sw = lineArt ? (ctx ? 0.95 : 1.35) : ctx ? 1.15 : 1.95;
    const fills = lineArt
      ? ['#FFFFFF', '#FFFFFF', '#FFFFFF']
      : opts.style === 'atelier_tint'
        ? ctx
          ? ['#FAFAFA', '#F4F4F3', '#ECECEB']
          : ['#F5EFE5', '#E9DFCE', '#DED0BA']
        : ctx
          ? ['#FFFFFF', '#FAFAFA', '#F4F4F4']
          : ['#FFFFFF', '#F8F8F7', '#EFEFED'];
    const dash = lineArt && ctx ? ' stroke-dasharray="4 3"' : '';

    const p100 = toSvg(b.x + b.dx, b.y, b.z);
    const p010 = toSvg(b.x, b.y + b.dy, b.z);
    const p110 = toSvg(b.x + b.dx, b.y + b.dy, b.z);
    const p001 = toSvg(b.x, b.y, b.z + b.dz);
    const p101 = toSvg(b.x + b.dx, b.y, b.z + b.dz);
    const p011 = toSvg(b.x, b.y + b.dy, b.z + b.dz);
    const p111 = toSvg(b.x + b.dx, b.y + b.dy, b.z + b.dz);
    const poly = (arr: {x: number; y: number}[], fill: string) =>
      `<polygon points="${arr.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${dash}/>`;

    svgParts += poly([p011, p111, p110, p010], fills[1]);
    svgParts += poly([p101, p111, p110, p100], fills[2]);
    svgParts += poly([p001, p101, p111, p011], fills[0]);
    if (b.isBrace && lineArt) {
      svgParts += `<line x1="${p011.x.toFixed(1)}" y1="${p011.y.toFixed(1)}" x2="${p101.x.toFixed(1)}" y2="${p101.y.toFixed(1)}" stroke="${stroke}" stroke-width="0.9" stroke-dasharray="3 2"/>`;
    }
  }

  if (step?.showDiagonals) {
    const a = toSvg(60, 60, H - 30);
    const c = toSvg(W - 60, D - 60, H - 30);
    const b = toSvg(W - 60, 60, H - 30);
    const d = toSvg(60, D - 60, H - 30);
    const m = toSvg(W / 2, D / 2, H - 10);
    svgParts += `<line x1="${a.x}" y1="${a.y}" x2="${c.x}" y2="${c.y}" stroke="#171717" stroke-width="1.8" stroke-dasharray="7 4"/>`;
    svgParts += `<line x1="${b.x}" y1="${b.y}" x2="${d.x}" y2="${d.y}" stroke="#171717" stroke-width="1.8" stroke-dasharray="7 4"/>`;
    svgParts += `<rect x="${m.x - 42}" y="${m.y - 13}" width="84" height="24" rx="4" fill="#171717"/><text x="${m.x}" y="${m.y + 4}" text-anchor="middle" font-size="12" font-weight="700" font-family="JetBrains Mono,monospace" fill="#FFF">AC = BD</text>`;
  }

  if (mode === 'cover') {
    const w1 = toSvg(0, D + 80, 0);
    const w2 = toSvg(W, D + 80, 0);
    const d1 = toSvg(W + 80, 0, 0);
    const d2 = toSvg(W + 80, D, 0);
    const h1 = toSvg(W + 90, 0, 0);
    const h2 = toSvg(W + 90, 0, H);
    svgParts += `<g stroke="#525252" stroke-width="1.2">
      <line x1="${w1.x}" y1="${w1.y}" x2="${w2.x}" y2="${w2.y}"/>
      <text x="${(w1.x + w2.x) / 2}" y="${(w1.y + w2.y) / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="700" font-family="JetBrains Mono,monospace" fill="#171717" stroke="none">${W} mm</text>
      <line x1="${d1.x}" y1="${d1.y}" x2="${d2.x}" y2="${d2.y}"/>
      <text x="${(d1.x + d2.x) / 2}" y="${(d1.y + d2.y) / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="700" font-family="JetBrains Mono,monospace" fill="#171717" stroke="none">${D} mm</text>
      <line x1="${h1.x}" y1="${h1.y}" x2="${h2.x}" y2="${h2.y}"/>
      <text x="${h1.x + 34}" y="${(h1.y + h2.y) / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="700" font-family="JetBrains Mono,monospace" fill="#171717" stroke="none">${H} mm</text>
    </g>`;
  }

  if (showCallouts) {
    const candidates = sorted
      .filter((b) => mode === 'exploded' || b.isFocus)
      .map((b) => {
        const a = toSvg(b.x + b.dx * 0.55, b.y + b.dy * 0.55, b.z + b.dz * 0.65);
        return {partId: b.partId, ax: a.x, ay: a.y, side: a.x < canvasW * 0.5 ? ('left' as const) : ('right' as const)};
      });

    const solveCol = (items: typeof candidates, colX: number) => {
      const gap = badgeR * 2 + 9;
      const top = badgeR + 14;
      const bottom = canvasH - badgeR - 14;
      const placed = [...items]
        .sort((a, b) => a.ay - b.ay)
        .map((c) => ({...c, bx: colX, by: Math.max(top, Math.min(bottom, c.ay))}));
      for (let i = 1; i < placed.length; i++) {
        if (placed[i].by - placed[i - 1].by < gap) placed[i].by = placed[i - 1].by + gap;
      }
      return placed;
    };

    const allBadges = [
      ...solveCol(
        candidates.filter((c) => c.side === 'left'),
        badgeR + 22
      ),
      ...solveCol(
        candidates.filter((c) => c.side === 'right'),
        canvasW - badgeR - 22
      ),
    ];

    for (const c of allBadges) {
      const ex = c.side === 'left' ? c.bx + badgeR + 16 : c.bx - badgeR - 16;
      const pts = `${c.bx.toFixed(1)},${c.by.toFixed(1)} ${ex.toFixed(1)},${c.by.toFixed(1)} ${c.ax.toFixed(1)},${c.ay.toFixed(1)}`;
      svgParts += `<polyline points="${pts}" fill="none" stroke="#FFF" stroke-width="4.2" stroke-linecap="round"/>
        <polyline points="${pts}" fill="none" stroke="#171717" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="${c.bx.toFixed(1)}" cy="${c.by.toFixed(1)}" r="${badgeR}" fill="#171717" stroke="#FFF" stroke-width="2.5"/>
        <text x="${c.bx.toFixed(1)}" y="${(c.by + badgeFont * 0.36).toFixed(1)}" text-anchor="middle" font-size="${badgeFont}" font-weight="800" font-family="Outfit,sans-serif" fill="#FFF">${c.partId}</text>`;
    }
  }

  return `<svg viewBox="0 0 ${canvasW} ${canvasH}" style="width:100%;height:100%;display:block" xmlns="http://www.w3.org/2000/svg"><rect width="${canvasW}" height="${canvasH}" fill="#FFF"/>${svgParts}</svg>`;
}