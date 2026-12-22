export interface ToolLearningProgress {
  productSlug: string;
  inspectedPartIds: string[];
  completedDiscoveryIds: string[];
  completedPredictIds: string[];
  completedPracticeIds: string[];
  completedExamIds: string[];
  lastVisitedAt: string;
  lastMode: 'discover' | 'learn' | 'practice' | 'exam';
}

export interface LearningScoreBreakdown {
  partKnowledge: number; // max 20
  functionKnowledge: number; // max 20
  mechanicalGrasp: number; // max 20
  practiceScore: number; // max 20
  safetyScore: number; // max 20
  total: number; // max 100
  completedActivities: number;
  totalActivities: number;
}

export interface ProgressStorageAdapter {
  loadAll(): Record<string, ToolLearningProgress>;
  saveAll(data: Record<string, ToolLearningProgress>): void;
  getLastVisitedSlug(): string | null;
  setLastVisitedSlug(slug: string): void;
}

const STORAGE_KEY = 'talas_academy_progress_v1';
const LAST_VISITED_KEY = 'talas_academy_last_slug_v1';

class LocalProgressAdapter implements ProgressStorageAdapter {
  loadAll(): Record<string, ToolLearningProgress> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
      return {};
    }
  }

  saveAll(data: Record<string, ToolLearningProgress>): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  getLastVisitedSlug(): string | null {
    try {
      return window.localStorage.getItem(LAST_VISITED_KEY);
    } catch {
      return null;
    }
  }

  setLastVisitedSlug(slug: string): void {
    try {
      window.localStorage.setItem(LAST_VISITED_KEY, slug);
    } catch {
      // Ignore
    }
  }
}

export const progressStorage: ProgressStorageAdapter = new LocalProgressAdapter();

export function createEmptyProgress(productSlug: string): ToolLearningProgress {
  return {
    productSlug,
    inspectedPartIds: [],
    completedDiscoveryIds: [],
    completedPredictIds: [],
    completedPracticeIds: [],
    completedExamIds: [],
    lastVisitedAt: new Date().toISOString(),
    lastMode: 'discover',
  };
}

export function getToolProgress(productSlug: string): ToolLearningProgress {
  const all = progressStorage.loadAll();
  return all[productSlug] ?? createEmptyProgress(productSlug);
}

export function saveToolProgress(progress: ToolLearningProgress): ToolLearningProgress {
  const all = progressStorage.loadAll();
  const updated: ToolLearningProgress = {
    ...progress,
    lastVisitedAt: new Date().toISOString(),
  };
  all[progress.productSlug] = updated;
  progressStorage.saveAll(all);
  progressStorage.setLastVisitedSlug(progress.productSlug);
  return updated;
}

export function computeToolScore(
  progress: ToolLearningProgress,
  totalParts = 8
): LearningScoreBreakdown {
  const partKnowledge = Math.min(20, Math.round((progress.completedDiscoveryIds.length / 5) * 20));
  const functionKnowledge = Math.min(
    20,
    Math.round((progress.inspectedPartIds.length / Math.max(1, totalParts)) * 20)
  );
  const mechanicalGrasp = Math.min(20, Math.round((progress.completedPredictIds.length / 5) * 20));
  const practiceScore = Math.min(20, Math.round((progress.completedPracticeIds.length / 6) * 20));
  const safetyScore = Math.min(20, Math.round((progress.completedExamIds.length / 4) * 20));

  const total = partKnowledge + functionKnowledge + mechanicalGrasp + practiceScore + safetyScore;
  const completedActivities =
    progress.completedDiscoveryIds.length +
    progress.completedPredictIds.length +
    progress.completedPracticeIds.length +
    progress.completedExamIds.length;

  return {
    partKnowledge,
    functionKnowledge,
    mechanicalGrasp,
    practiceScore,
    safetyScore,
    total,
    completedActivities,
    totalActivities: 20,
  };
}

export function computeBoschGts254Score(progress: ToolLearningProgress): LearningScoreBreakdown {
  return computeToolScore(progress, 12);
}
