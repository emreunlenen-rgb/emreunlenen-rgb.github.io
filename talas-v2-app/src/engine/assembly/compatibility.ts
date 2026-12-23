import {FURNITURE_CATALOG} from '../../data/furnitureCatalog';
import {canBuildRectMasa} from './buildProject';
import type {FurnitureCompatibility} from './types';

export function scanFurnitureAssemblyCompatibility(): FurnitureCompatibility[] {
  return FURNITURE_CATALOG.map((model) => {
    if (canBuildRectMasa(model)) {
      const missingJoinery = model.parts.some((p) => !p.baglanti?.trim());
      if (missingJoinery) {
        return {
          furnitureId: model.id,
          code: model.code,
          name: model.name,
          status: 'missing_joinery',
          detail: 'Kayıtlı parçalardan birinde bağlantı alanı boş.',
        };
      }
      return {
        furnitureId: model.id,
        code: model.code,
        name: model.name,
        status: 'full',
        detail: 'Dikdörtgen kayıtlı masa montaj motoru ile uyumlu.',
      };
    }
    if (model.category === 'masa' && model.parts.length >= 4) {
      return {
        furnitureId: model.id,
        code: model.code,
        name: model.name,
        status: 'manual_review',
        detail: 'Masa geometrisi özel (A-kiriş, H-gergi vb.); manuel adım haritası gerekir.',
      };
    }
    if (model.category === 'masa' || model.category === 'sandalye' || model.category === 'tabure') {
      return {
        furnitureId: model.id,
        code: model.code,
        name: model.name,
        status: 'missing_geometry',
        detail: 'Standart P01/A01/K01/K02/K03 seti yok.',
      };
    }
    return {
      furnitureId: model.id,
      code: model.code,
      name: model.name,
      status: 'unsupported',
      detail: `Kategori “${model.category}” bu montaj motoru sürümünde henüz desteklenmiyor.`,
    };
  });
}