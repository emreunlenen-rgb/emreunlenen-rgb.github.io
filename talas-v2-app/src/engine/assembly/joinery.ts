import type {JoineryKind} from './types';

export function inferJoineryFromBaglanti(text: string): JoineryKind {
  const t = text.toLocaleLowerCase('tr-TR');
  if (/kavela|ø8|dowel/i.test(t)) return 'dowel';
  if (/vida|screw|cıvata|confirmat|minifix/i.test(t)) return 'screw';
  if (/tabla bağ|sekiz|hareket pay/i.test(t)) return 'table_connector';
  if (/tutkal|yapıştır/i.test(t)) return 'glue_surface';
  if (/takoz|köşe|blok|45°/i.test(t)) return 'corner_block';
  return 'unknown';
}

export const JOINERY_LABELS: Record<JoineryKind, string> = {
  dowel: 'Ahşap kavela',
  screw: 'Vida / cıvata',
  table_connector: 'Tabla bağlantısı',
  glue_surface: 'Tutkal yüzeyi',
  corner_block: 'Köşe takviye',
  unknown: 'Doğrulanmamış bağlantı',
};