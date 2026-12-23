import rawFurnitureItems from './furnitureItems.json';

export type WoodSpeciesId = 'pine' | 'birch' | 'oak' | 'dark';

export interface WoodSpecies {
  id: WoodSpeciesId;
  name: string;
  defaultPricePerM3: number; // TL / m³
  densityKgM3: number;
  swatchHex: string;
}

export const WOOD_SPECIES: Record<WoodSpeciesId, WoodSpecies> = {
  pine: {
    id: 'pine',
    name: 'Masif Çam',
    defaultPricePerM3: 22000,
    densityKgM3: 520,
    swatchHex: '#DFC59B',
  },
  birch: {
    id: 'birch',
    name: 'Masif Huş / Kayın',
    defaultPricePerM3: 34000,
    densityKgM3: 680,
    swatchHex: '#D8BE98',
  },
  oak: {
    id: 'oak',
    name: 'Masif Meşe',
    defaultPricePerM3: 58000,
    densityKgM3: 720,
    swatchHex: '#B68A56',
  },
  dark: {
    id: 'dark',
    name: 'Masif Ceviz / Akasya',
    defaultPricePerM3: 88000,
    densityKgM3: 660,
    swatchHex: '#6F4A32',
  },
};

export interface FurniturePart {
  kod: string;
  ad: string;
  adet: number;
  boy: number;
  en: number;
  kalinlik: number;
  aciSol: string;
  aciSag: string;
  egim: string;
  baglanti: string;
}

export interface FurnitureModel {
  id: string;
  category: 'masa' | 'sandalye' | 'tabure' | 'kanepe' | string;
  categoryLabel: string;
  code: string;
  name: string;
  subtitle: string;
  wood: string;
  woodMat: WoodSpeciesId;
  dims: {
    w: number;
    d: number;
    h: number;
    topT?: number;
    legB?: number;
    overhang?: number;
    splayDeg?: number;
    seatH?: number;
    backH?: number;
    seatT?: number;
    [key: string]: number | undefined;
  };
  keyAngle: string;
  joinery: string;
  difficulty: string;
  parts: FurniturePart[];
  hardware: string[];
  steps: string[];
  safety?: string;
  manualFile?: string;
}

export const FURNITURE_CATALOG: FurnitureModel[] = rawFurnitureItems as FurnitureModel[];

export interface LumberPartInput {
  kod: string;
  ad: string;
  adet: number;
  boy: number;
  en: number;
  kalinlik: number;
}

export interface LumberCostBreakdown {
  netM3: number;
  grossM3: number;
  weightKg: number;
  areaM2: number;
  woodCostTl: number;
  finishCostTl: number;
  hardwareCostTl: number;
  totalCostTl: number;
  partCount: number;
}

export function calculateLumberCost(
  parts: LumberPartInput[],
  opts: {
    woodId: WoodSpeciesId;
    pricePerM3?: number;
    wastePct?: number;
    finishPerM2?: number;
    hardwareItems?: number;
    hardwareUnitTl?: number;
  }
): LumberCostBreakdown {
  const species = WOOD_SPECIES[opts.woodId] ?? WOOD_SPECIES.pine;
  const pricePerM3 = opts.pricePerM3 ?? species.defaultPricePerM3;
  const wastePct = opts.wastePct ?? 15;
  const finishPerM2 = opts.finishPerM2 ?? 180;
  const hardwareUnitTl = opts.hardwareUnitTl ?? 45;

  let netM3 = 0;
  let areaM2 = 0;
  let partCount = 0;

  for (const p of parts) {
    const adet = Math.max(0, Number(p.adet) || 0);
    const boy = Math.max(0, Number(p.boy) || 0);
    const en = Math.max(0, Number(p.en) || 0);
    const kal = Math.max(0, Number(p.kalinlik) || 0);
    partCount += adet;
    netM3 += (adet * boy * en * kal) / 1e9;
    // Total finish surface area (2 faces + 4 edges) in m²
    areaM2 += (adet * 2 * (boy * en + boy * kal + en * kal)) / 1e6;
  }

  const grossM3 = netM3 * (1 + wastePct / 100);
  const weightKg = netM3 * species.densityKgM3;
  const woodCostTl = Math.round(grossM3 * pricePerM3);
  const finishCostTl = Math.round(areaM2 * finishPerM2);
  const hardwareCostTl = Math.round((opts.hardwareItems ?? 0) * hardwareUnitTl);
  const totalCostTl = woodCostTl + finishCostTl + hardwareCostTl;

  return {
    netM3,
    grossM3,
    weightKg,
    areaM2,
    woodCostTl,
    finishCostTl,
    hardwareCostTl,
    totalCostTl,
    partCount,
  };
}

export interface SheetPlacement {
  sheetIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated: boolean;
  label: string;
  kod: string;
}

export interface SheetNestingResult {
  sheetW: number;
  sheetH: number;
  kerf: number;
  sheetCount: number;
  placements: SheetPlacement[];
  efficiencyPct: number;
  wastePct: number;
  unplacedCount: number;
}

/**
 * Deterministic 2D guillotine-shelf nesting algorithm for plywood/MDF cut sheets.
 */
export function packSheetCutList(
  parts: Array<{kod: string; ad: string; adet: number; boy: number; en: number}>,
  sheetW = 2800,
  sheetH = 2100,
  kerf = 4
): SheetNestingResult {
  const expanded: Array<{kod: string; label: string; w: number; h: number}> = [];
  for (const p of parts) {
    const qty = Math.min(40, Math.max(0, Math.round(p.adet)));
    const w = Math.max(20, Math.round(p.boy));
    const h = Math.max(20, Math.round(p.en));
    for (let i = 0; i < qty; i++) {
      expanded.push({kod: p.kod, label: `${p.kod} · ${p.ad}`, w, h});
    }
  }
  // Sort tallest first for compact shelf rows
  expanded.sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h));

  interface Shelf {
    y: number;
    height: number;
    cursorX: number;
  }
  const sheets: Shelf[][] = [[]];
  const placements: SheetPlacement[] = [];
  let placedArea = 0;
  let unplacedCount = 0;

  for (const item of expanded) {
    let placed = false;
    const orientations: Array<{w: number; h: number; rotated: boolean}> = [
      {w: item.w, h: item.h, rotated: false},
      {w: item.h, h: item.w, rotated: true},
    ];

    for (let sIdx = 0; sIdx < sheets.length && !placed; sIdx++) {
      const shelves = sheets[sIdx];
      // Try existing shelves first
      for (const shelf of shelves) {
        for (const o of orientations) {
          if (o.h <= shelf.height && shelf.cursorX + o.w <= sheetW) {
            placements.push({
              sheetIndex: sIdx,
              x: shelf.cursorX,
              y: shelf.y,
              w: o.w,
              h: o.h,
              rotated: o.rotated,
              label: item.label,
              kod: item.kod,
            });
            shelf.cursorX += o.w + kerf;
            placedArea += o.w * o.h;
            placed = true;
            break;
          }
        }
        if (placed) break;
      }

      // Open a new shelf on this sheet
      if (!placed) {
        const nextY =
          shelves.length === 0
            ? 0
            : shelves[shelves.length - 1].y + shelves[shelves.length - 1].height + kerf;
        for (const o of orientations) {
          if (o.w <= sheetW && nextY + o.h <= sheetH) {
            const newShelf: Shelf = {y: nextY, height: o.h, cursorX: o.w + kerf};
            shelves.push(newShelf);
            placements.push({
              sheetIndex: sIdx,
              x: 0,
              y: nextY,
              w: o.w,
              h: o.h,
              rotated: o.rotated,
              label: item.label,
              kod: item.kod,
            });
            placedArea += o.w * o.h;
            placed = true;
            break;
          }
        }
      }
    }

    // Open a fresh sheet if needed
    if (!placed) {
      const fit = orientations.find((o) => o.w <= sheetW && o.h <= sheetH);
      if (fit) {
        const sIdx = sheets.length;
        sheets.push([{y: 0, height: fit.h, cursorX: fit.w + kerf}]);
        placements.push({
          sheetIndex: sIdx,
          x: 0,
          y: 0,
          w: fit.w,
          h: fit.h,
          rotated: fit.rotated,
          label: item.label,
          kod: item.kod,
        });
        placedArea += fit.w * fit.h;
      } else {
        unplacedCount++;
      }
    }
  }

  const totalSheetArea = Math.max(1, sheets.length * sheetW * sheetH);
  const efficiencyPct = Math.min(100, Math.round((placedArea / totalSheetArea) * 1000) / 10);
  const wastePct = Math.max(0, Math.round((100 - efficiencyPct) * 10) / 10);

  return {
    sheetW,
    sheetH,
    kerf,
    sheetCount: sheets.length,
    placements,
    efficiencyPct,
    wastePct,
    unplacedCount,
  };
}
