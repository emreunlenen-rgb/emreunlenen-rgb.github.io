import type {GeneratedRoomFurniturePlan, RoomDesignMode} from '../engine/geminiAi';

export type DesignPublishStatus = 'taslak' | 'incelemede' | 'yayinda';

export interface SavedCustomDesign {
  id: string;
  createdAt: string;
  furnitureType: string;
  designMode: RoomDesignMode;
  thumbnailDataUrl: string | null;
  plan: GeneratedRoomFurniturePlan;
  publishStatus: DesignPublishStatus;
  publishedAt?: string;
}

export const CUSTOM_DESIGNS_STORAGE_KEY = 'talas.custom_designs.v1';
export const CUSTOM_DESIGNS_UPDATED_EVENT = 'talas:custom-designs-updated';

export function loadCustomDesigns(): SavedCustomDesign[] {
  try {
    const raw = localStorage.getItem(CUSTOM_DESIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as SavedCustomDesign[];
  } catch {
    // ignore
  }
  return [];
}

function persistCustomDesigns(list: SavedCustomDesign[]): void {
  try {
    localStorage.setItem(CUSTOM_DESIGNS_STORAGE_KEY, JSON.stringify(list.slice(0, 24)));
    window.dispatchEvent(new CustomEvent(CUSTOM_DESIGNS_UPDATED_EVENT));
  } catch {
    // If quota exceeded due to thumbnails, strip oldest thumbnails and retry
    try {
      const lean = list.slice(0, 20).map((item, idx) => (idx > 4 ? {...item, thumbnailDataUrl: null} : item));
      localStorage.setItem(CUSTOM_DESIGNS_STORAGE_KEY, JSON.stringify(lean));
      window.dispatchEvent(new CustomEvent(CUSTOM_DESIGNS_UPDATED_EVENT));
    } catch {
      // ignore
    }
  }
}

export function saveCustomDesign(input: {
  id?: string;
  furnitureType: string;
  designMode: RoomDesignMode;
  thumbnailDataUrl: string | null;
  plan: GeneratedRoomFurniturePlan;
}): SavedCustomDesign {
  const list = loadCustomDesigns();
  const existingIdx = input.id ? list.findIndex((d) => d.id === input.id) : -1;
  if (existingIdx >= 0) {
    const updated: SavedCustomDesign = {
      ...list[existingIdx],
      furnitureType: input.furnitureType,
      designMode: input.designMode,
      thumbnailDataUrl: input.thumbnailDataUrl ?? list[existingIdx].thumbnailDataUrl,
      plan: input.plan,
    };
    list[existingIdx] = updated;
    persistCustomDesigns(list);
    return updated;
  }

  const created: SavedCustomDesign = {
    id: input.id || `ozel_${Date.now()}`,
    createdAt: new Date().toISOString(),
    furnitureType: input.furnitureType,
    designMode: input.designMode,
    thumbnailDataUrl: input.thumbnailDataUrl,
    plan: input.plan,
    publishStatus: 'taslak',
  };
  persistCustomDesigns([created, ...list]);
  return created;
}

export function updateDesignPublishStatus(
  id: string,
  status: DesignPublishStatus
): SavedCustomDesign | null {
  const list = loadCustomDesigns();
  const idx = list.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  const updated: SavedCustomDesign = {
    ...list[idx],
    publishStatus: status,
    publishedAt: status === 'yayinda' ? new Date().toISOString() : list[idx].publishedAt,
  };
  list[idx] = updated;
  persistCustomDesigns(list);
  return updated;
}

export function deleteCustomDesign(id: string): void {
  const list = loadCustomDesigns().filter((d) => d.id !== id);
  persistCustomDesigns(list);
}
