import {MASTERY_TIERS} from '../data/masteryTracks';
import {computeToolScore, progressStorage} from './progressStore';

export interface UstalikRank {
  id: string;
  name: string;
  minTp: number;
  desc: string;
}

export const USTALIK_RANKS: UstalikRank[] = [
  {id: 'cirak', name: 'Çırak', minTp: 0, desc: 'Temel ölçü, gönye ve güvenli kesime ilk adım'},
  {id: 'kalfa', name: 'Kalfa', minTp: 250, desc: 'Kesim izi, kavela delikleri ve gönye kontrolünde yetkin'},
  {id: 'usta', name: 'Usta', minTp: 750, desc: 'Çok parçalı ahşap mobilya üretiminde bağımsız usta'},
  {id: 'basmarangoz', name: 'Başmarangoz', minTp: 1500, desc: 'Açılı kesim, makine güvenliği ve atölye planlama lideri'},
  {
    id: 'pro_tasarimci',
    name: 'Profesyonel Tasarımcı',
    minTp: 2400,
    desc: 'Tasarım, levha paftası, maliyet ve uçtan uca imalat ustası',
  },
];

export interface UstalikState {
  displayName: string;
  workshopName: string;
  completedTrackKeys: string[]; // e.g. "raf:0"
  perfectTrackKeys: string[];
  completedFurnitureIds: string[]; // e.g. "kuzey_masa"
  milestones: {
    paftaUsed?: boolean;
    costUsed?: boolean;
  };
  customDesignTpKeys?: string[]; // e.g. "ozel_123:saved", "ozel_123:review", "ozel_123:published"
  recentLog: Array<{at: string; label: string; tp: number}>;
}

const STORAGE_KEY = 'talas.v2.ustalik.1';
export const USTALIK_UPDATED_EVENT = 'talas-ustalik-updated';

function defaultState(): UstalikState {
  return {
    displayName: '',
    workshopName: '',
    completedTrackKeys: [],
    perfectTrackKeys: [],
    completedFurnitureIds: [],
    milestones: {},
    customDesignTpKeys: [],
    recentLog: [],
  };
}

export function loadUstalikState(): UstalikState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<UstalikState>;
    return {
      ...defaultState(),
      ...parsed,
      completedTrackKeys: Array.isArray(parsed.completedTrackKeys) ? parsed.completedTrackKeys : [],
      perfectTrackKeys: Array.isArray(parsed.perfectTrackKeys) ? parsed.perfectTrackKeys : [],
      completedFurnitureIds: Array.isArray(parsed.completedFurnitureIds) ? parsed.completedFurnitureIds : [],
      milestones: parsed.milestones && typeof parsed.milestones === 'object' ? parsed.milestones : {},
      customDesignTpKeys: Array.isArray(parsed.customDesignTpKeys) ? parsed.customDesignTpKeys : [],
      recentLog: Array.isArray(parsed.recentLog) ? parsed.recentLog.slice(0, 20) : [],
    };
  } catch {
    return defaultState();
  }
}

export function saveUstalikState(next: UstalikState): UstalikState {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  window.dispatchEvent(new CustomEvent(USTALIK_UPDATED_EVENT));
  return next;
}

export function completeMasteryTask(
  trackId: string,
  levelIndex: number,
  label: string,
  isFirstTryPerfect: boolean
): UstalikState {
  const cur = loadUstalikState();
  const key = `${trackId}:${levelIndex}`;
  const already = cur.completedTrackKeys.includes(key);
  const tierTp = MASTERY_TIERS[levelIndex]?.tp ?? 40;
  let earned = 0;

  if (!already) {
    cur.completedTrackKeys.push(key);
    earned += tierTp;
  }
  if (isFirstTryPerfect && !cur.perfectTrackKeys.includes(key)) {
    cur.perfectTrackKeys.push(key);
    earned += 25;
  }
  if (earned > 0) {
    cur.recentLog = [
      {at: new Date().toISOString(), label, tp: earned},
      ...cur.recentLog,
    ].slice(0, 20);
  }
  return saveUstalikState(cur);
}

export function toggleFurnitureCompleted(modelId: string, modelName: string): UstalikState {
  const cur = loadUstalikState();
  const exists = cur.completedFurnitureIds.includes(modelId);
  if (exists) {
    cur.completedFurnitureIds = cur.completedFurnitureIds.filter((id) => id !== modelId);
  } else {
    cur.completedFurnitureIds.push(modelId);
    cur.recentLog = [
      {at: new Date().toISOString(), label: `Mobilya Planı Tamamlandı: ${modelName}`, tp: 150},
      ...cur.recentLog,
    ].slice(0, 20);
  }
  return saveUstalikState(cur);
}

export function recordWorkbenchMilestone(kind: 'paftaUsed' | 'costUsed', label: string): UstalikState {
  const cur = loadUstalikState();
  if (cur.milestones[kind]) return cur;
  cur.milestones[kind] = true;
  const tp = kind === 'paftaUsed' ? 60 : 30;
  cur.recentLog = [{at: new Date().toISOString(), label, tp}, ...cur.recentLog].slice(0, 20);
  return saveUstalikState(cur);
}

export function recordCustomDesignTp(
  designId: string,
  title: string,
  kind: 'saved' | 'review' | 'published'
): UstalikState {
  const cur = loadUstalikState();
  const keys = Array.isArray(cur.customDesignTpKeys) ? [...cur.customDesignTpKeys] : [];
  const token = `${designId}:${kind}`;
  if (keys.includes(token)) return cur;
  keys.push(token);
  cur.customDesignTpKeys = keys;
  const tp = kind === 'published' ? 60 : kind === 'review' ? 25 : 30;
  const prefix =
    kind === 'published'
      ? 'Topluluk Kütüphanesinde Yayınlandı'
      : kind === 'review'
        ? 'Editör Onayına Gönderildi'
        : 'Özel Tasarım Kaydedildi';
  cur.recentLog = [{at: new Date().toISOString(), label: `${prefix}: ${title}`, tp}, ...cur.recentLog].slice(0, 20);
  return saveUstalikState(cur);
}

export function computeTotalUstalikTp(state: UstalikState): {
  totalTp: number;
  trackTp: number;
  furnitureTp: number;
  machineTp: number;
  milestoneTp: number;
  rank: UstalikRank;
  nextRank: UstalikRank | null;
} {
  let trackTp = 0;
  for (const key of state.completedTrackKeys) {
    const lvl = Number(key.split(':')[1] ?? 0);
    trackTp += MASTERY_TIERS[lvl]?.tp ?? 40;
  }
  trackTp += state.perfectTrackKeys.length * 25;

  const furnitureTp = state.completedFurnitureIds.length * 150;

  // Include TP earned across our 108 3D Workshop Machine tutorials
  let machineTp = 0;
  const allTools = progressStorage.loadAll();
  for (const slug of Object.keys(allTools)) {
    const rec = allTools[slug];
    const totalParts = slug === 'bosch-gts-254' ? 12 : 8;
    machineTp += computeToolScore(rec, totalParts).total;
  }

  const customDesignTp = (state.customDesignTpKeys ?? []).reduce((sum, token) => {
    if (token.endsWith(':published')) return sum + 60;
    if (token.endsWith(':review')) return sum + 25;
    return sum + 30;
  }, 0);
  const milestoneTp = (state.milestones.paftaUsed ? 60 : 0) + (state.milestones.costUsed ? 30 : 0) + customDesignTp;
  const totalTp = trackTp + furnitureTp + machineTp + milestoneTp;

  let rank = USTALIK_RANKS[0];
  let nextRank: UstalikRank | null = USTALIK_RANKS[1] ?? null;
  for (let i = 0; i < USTALIK_RANKS.length; i++) {
    if (totalTp >= USTALIK_RANKS[i].minTp) {
      rank = USTALIK_RANKS[i];
      nextRank = USTALIK_RANKS[i + 1] ?? null;
    }
  }

  return {totalTp, trackTp, furnitureTp, machineTp, milestoneTp, rank, nextRank};
}

export function exportUstalikBackupJson(): string {
  return JSON.stringify(
    {
      schema: 'talas-v2-backup',
      exportedAt: new Date().toISOString(),
      ustalik: loadUstalikState(),
      machines: progressStorage.loadAll(),
    },
    null,
    2
  );
}

export function importUstalikBackupJson(rawText: string): boolean {
  try {
    const parsed = JSON.parse(rawText);
    if (parsed?.ustalik) {
      saveUstalikState(parsed.ustalik);
    }
    const machinesPayload = parsed?.machines?.tools ?? parsed?.machines;
    if (machinesPayload && typeof machinesPayload === 'object') {
      progressStorage.saveAll(machinesPayload);
    }
    return true;
  } catch {
    return false;
  }
}
