import {getFurnitureModelById} from '../buildProject';
import {buildTk01CevizKanepeManual} from './tk01CevizKanepeManual';
import type {TalasManualInput} from './manualTypes';

/** Montaj projesi olmadan katalogdan vektör kılavuz üretir. */
export function furnitureToTalasManual(furnitureId: string): TalasManualInput | null {
  const model = getFurnitureModelById(furnitureId);
  if (!model) return null;

  const tk01 = buildTk01CevizKanepeManual(model);
  if (tk01) return tk01;

  return null;
}