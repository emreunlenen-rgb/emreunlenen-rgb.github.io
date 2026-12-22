// TALAŞ Progress & Persistence Module (localStorage with swappable backend adapter)
const STORAGE_KEY = 'talas_academy_progress_v1';

export function loadAllProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getProductProgress(slug) {
  const all = loadAllProgress();
  return all[slug] || {
    productSlug: slug,
    inspectedPartIds: [],
    completedDiscoveryIds: [],
    completedPredictIds: [],
    completedPracticeIds: [],
    completedExamIds: [],
    lastVisitedAt: new Date().toISOString(),
    lastMode: 'discover',
  };
}

export function saveProductProgress(slug, patch) {
  const all = loadAllProgress();
  const current = getProductProgress(slug);
  all[slug] = { ...current, ...patch, lastVisitedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    localStorage.setItem('talas_academy_last_slug_v1', slug);
  } catch {}
  return all[slug];
}
