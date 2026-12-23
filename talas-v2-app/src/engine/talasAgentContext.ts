/** Live workshop / screen context consumed by Dijital Usta (Gemini). */

export interface WorkshopPartSnapshot {
  kod: string;
  ad: string;
  adet: number;
  boy: number;
  en: number;
  kalinlik: number;
  aciSol?: string;
  aciSag?: string;
}

export interface TalasAgentContext {
  screenLabel: string;
  furnitureId: string | null;
  furnitureTitle: string | null;
  furnitureCode: string | null;
  activeStep: number;
  maxStep: number;
  measuredPartIndex: number;
  completedSteps: number[];
  parts: WorkshopPartSnapshot[];
  currentPart: WorkshopPartSnapshot | null;
  nextPart: WorkshopPartSnapshot | null;
  lastCompletedPartIndex: number | null;
  updatedAt: string;
}

const EMPTY: TalasAgentContext = {
  screenLabel: 'TALAŞ',
  furnitureId: null,
  furnitureTitle: null,
  furnitureCode: null,
  activeStep: 0,
  maxStep: 8,
  measuredPartIndex: 0,
  completedSteps: [],
  parts: [],
  currentPart: null,
  nextPart: null,
  lastCompletedPartIndex: null,
  updatedAt: new Date(0).toISOString(),
};

let snapshot: TalasAgentContext = {...EMPTY};
const listeners = new Set<(ctx: TalasAgentContext) => void>();

export function getTalasAgentContext(): TalasAgentContext {
  return snapshot;
}

export function patchTalasAgentContext(patch: Partial<TalasAgentContext> & {screenLabel?: string}): void {
  snapshot = {
    ...snapshot,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  listeners.forEach((fn) => fn(snapshot));
}

export function resetWorkshopAgentContext(): void {
  snapshot = {
    ...EMPTY,
    screenLabel: snapshot.screenLabel,
    updatedAt: new Date().toISOString(),
  };
  listeners.forEach((fn) => fn(snapshot));
}

export function subscribeTalasAgentContext(fn: (ctx: TalasAgentContext) => void): () => void {
  listeners.add(fn);
  fn(snapshot);
  return () => listeners.delete(fn);
}

export function formatAgentContextForPrompt(ctx: TalasAgentContext): string {
  const lines: string[] = [
    `Ekran: ${ctx.screenLabel}`,
  ];
  if (ctx.furnitureTitle) {
    lines.push(`Aktif mobilya: ${ctx.furnitureCode || ''} ${ctx.furnitureTitle}`.trim());
    lines.push(`Montaj adımı: ${ctx.activeStep} / ${ctx.maxStep}`);
    if (ctx.completedSteps.length) {
      lines.push(`Tamamlanan adımlar: ${ctx.completedSteps.join(', ')}`);
    }
    if (ctx.parts.length) {
      lines.push('Parça listesi (sıra ile):');
      ctx.parts.forEach((p, i) => {
        lines.push(
          `${i + 1}. ${p.kod} ${p.ad}: ${p.adet} adet, ${p.boy}×${p.en}×${p.kalinlik} mm, sol ${p.aciSol || '90°'}, sağ ${p.aciSag || '90°'}`
        );
      });
    }
    if (ctx.currentPart) {
      lines.push(
        `Şu an odak parça (#${ctx.measuredPartIndex + 1}): ${ctx.currentPart.kod} ${ctx.currentPart.ad} — ${ctx.currentPart.boy}×${ctx.currentPart.en}×${ctx.currentPart.kalinlik} mm`
      );
    }
    if (ctx.nextPart) {
      lines.push(
        `Sıradaki parça: ${ctx.nextPart.kod} ${ctx.nextPart.ad} — ${ctx.nextPart.boy}×${ctx.nextPart.en}×${ctx.nextPart.kalinlik} mm, açılar ${ctx.nextPart.aciSol || '90°'} / ${ctx.nextPart.aciSag || '90°'}`
      );
    }
    if (ctx.lastCompletedPartIndex != null && ctx.lastCompletedPartIndex >= 0 && ctx.parts[ctx.lastCompletedPartIndex]) {
      const done = ctx.parts[ctx.lastCompletedPartIndex];
      lines.push(`Kullanıcı az önce ${ctx.lastCompletedPartIndex + 1}. parçayı (${done.kod}) bitirmiş olabilir; soruda "bitirdim" geçiyorsa bunu kabul et.`);
    }
  }
  return lines.join('\n');
}

export const TALAS_WORKSHOP_MESSAGE = 'talas-workshop-state';

export function parseWorkshopMessage(data: unknown): Partial<TalasAgentContext> | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.type !== TALAS_WORKSHOP_MESSAGE) return null;
  return {
    furnitureId: typeof d.furnitureId === 'string' ? d.furnitureId : null,
    furnitureTitle: typeof d.furnitureTitle === 'string' ? d.furnitureTitle : null,
    furnitureCode: typeof d.furnitureCode === 'string' ? d.furnitureCode : null,
    activeStep: typeof d.activeStep === 'number' ? d.activeStep : 0,
    maxStep: typeof d.maxStep === 'number' ? d.maxStep : 8,
    measuredPartIndex: typeof d.measuredPartIndex === 'number' ? d.measuredPartIndex : 0,
    completedSteps: Array.isArray(d.completedSteps)
      ? d.completedSteps.filter((x): x is number => typeof x === 'number')
      : [],
    parts: Array.isArray(d.parts) ? (d.parts as WorkshopPartSnapshot[]) : [],
    currentPart: (d.currentPart as WorkshopPartSnapshot) || null,
    nextPart: (d.nextPart as WorkshopPartSnapshot) || null,
    lastCompletedPartIndex:
      typeof d.lastCompletedPartIndex === 'number' ? d.lastCompletedPartIndex : null,
  };
}