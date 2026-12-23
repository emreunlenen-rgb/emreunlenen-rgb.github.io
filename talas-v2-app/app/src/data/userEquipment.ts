export type EquipmentCategory = 'el' | 'tasinabilir' | 'sabit';

export interface EquipmentOption {
  id: string;
  name: string;
  category: EquipmentCategory;
  categoryLabel: string;
}

export const EQUIPMENT_CATALOG: EquipmentOption[] = [
  // El Aletleri ve Ölçüm
  {id: 'el-testeresi', name: 'El / Japon Testeresi', category: 'el', categoryLabel: 'El Aletleri ve Ölçüm'},
  {id: 'metre-gonye', name: 'Şerit Metre ve Gönye', category: 'el', categoryLabel: 'El Aletleri ve Ölçüm'},
  {id: 'iskence', name: 'İşkence Seti', category: 'el', categoryLabel: 'El Aletleri ve Ölçüm'},
  {id: 'kavela-sablonu', name: 'Kavela Delme Şablonu', category: 'el', categoryLabel: 'El Aletleri ve Ölçüm'},
  {id: 'iskarpela-rende', name: 'İskarpela ve El Rendesi', category: 'el', categoryLabel: 'El Aletleri ve Ölçüm'},
  {id: 'zimpara-takozu', name: 'El Zımparası ve Takoz', category: 'el', categoryLabel: 'El Aletleri ve Ölçüm'},

  // Taşınabilir Elektrikli Aletler
  {id: 'akulu-matkap', name: 'Akülü Matkap / Vidalama', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'daire-testere', name: 'El Daire Testeresi', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'dekupaj', name: 'Dekupaj Testeresi', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'gonye-testere', name: 'Kızaklı Gönye Testere', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'dik-freze', name: 'Dik Freze', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'eksantrik-zimpara', name: 'Eksantrik / Titreşimli Zımpara', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'biskuvi-freze', name: 'Bisküvi Freze', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},
  {id: 'boya-tabancasi', name: 'Boya Püskürtme Tabancası', category: 'tasinabilir', categoryLabel: 'Taşınabilir Elektrikli Aletler'},

  // Sabit Atölye Makineleri
  {id: 'tezgah-testeresi', name: 'Tezgah Testeresi', category: 'sabit', categoryLabel: 'Sabit Atölye Makineleri'},
  {id: 'planya-kalinlik', name: 'Planya ve Kalınlık Makinesi', category: 'sabit', categoryLabel: 'Sabit Atölye Makineleri'},
  {id: 'sutunlu-matkap', name: 'Sütunlu Matkap', category: 'sabit', categoryLabel: 'Sabit Atölye Makineleri'},
  {id: 'serit-testere', name: 'Şerit Testere', category: 'sabit', categoryLabel: 'Sabit Atölye Makineleri'},
  {id: 'toz-emis', name: 'Atölye Süpürgesi / Toz Emiş', category: 'sabit', categoryLabel: 'Sabit Atölye Makineleri'},
];

export const EQUIPMENT_PRESETS: Array<{id: string; label: string; toolIds: string[]}> = [
  {
    id: 'ev',
    label: 'Evde Temel Set',
    toolIds: ['el-testeresi', 'metre-gonye', 'iskence', 'kavela-sablonu', 'zimpara-takozu', 'akulu-matkap'],
  },
  {
    id: 'hobi',
    label: 'Hobi Tezgahı Seti',
    toolIds: [
      'el-testeresi',
      'metre-gonye',
      'iskence',
      'kavela-sablonu',
      'akulu-matkap',
      'daire-testere',
      'gonye-testere',
      'dik-freze',
      'eksantrik-zimpara',
    ],
  },
  {
    id: 'atolye',
    label: 'Tam Marangozhane',
    toolIds: EQUIPMENT_CATALOG.map((e) => e.id),
  },
];

export const USER_EQUIPMENT_STORAGE_KEY = 'talas.user_equipment.v1';
export const USER_EQUIPMENT_ONBOARDED_KEY = 'talas.user_equipment_onboarded.v1';
export const USER_EQUIPMENT_UPDATED_EVENT = 'talas:equipment-updated';

export function loadUserEquipmentIds(): string[] {
  try {
    const raw = localStorage.getItem(USER_EQUIPMENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveUserEquipmentIds(ids: string[], markOnboarded = true): void {
  try {
    const unique = Array.from(new Set(ids));
    localStorage.setItem(USER_EQUIPMENT_STORAGE_KEY, JSON.stringify(unique));
    if (markOnboarded) {
      localStorage.setItem(USER_EQUIPMENT_ONBOARDED_KEY, '1');
    }
    window.dispatchEvent(new CustomEvent(USER_EQUIPMENT_UPDATED_EVENT, {detail: {ids: unique}}));
  } catch {
    // ignore
  }
}

export function isEquipmentOnboarded(): boolean {
  try {
    return localStorage.getItem(USER_EQUIPMENT_ONBOARDED_KEY) === '1';
  } catch {
    return true;
  }
}

export function markEquipmentOnboarded(): void {
  try {
    localStorage.setItem(USER_EQUIPMENT_ONBOARDED_KEY, '1');
  } catch {
    // ignore
  }
}

export function getUserEquipmentNames(ids?: string[]): string[] {
  const active = ids ?? loadUserEquipmentIds();
  return EQUIPMENT_CATALOG.filter((e) => active.includes(e.id)).map((e) => e.name);
}
