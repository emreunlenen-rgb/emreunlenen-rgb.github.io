import type {ProductEntry} from './catalog';

/**
 * TALAŞ Marka-Bağımsız (Brand-Neutral) Cihaz Adlandırma Katmanı.
 * Ticari marka isimlerini arayüzden ayırarak etik, tarafsız ve hukuki riskten arınmış
 * dijital eğitim kılavuzu adları üretir.
 */
export function getNeutralDeviceInfo(product: ProductEntry): {
  title: string;
  seriesLabel: string;
  badge: string;
} {
  const isProTier =
    product.brandLine?.toLowerCase().includes('professional') ||
    product.brand === 'Makita' ||
    product.brand === 'Bessey' ||
    product.brand === 'Mitutoyo' ||
    product.brand === 'Stanley' ||
    product.brand === 'Gyokucho' ||
    product.brand === 'Narex' ||
    product.brand === 'Kreg' ||
    product.brand === 'Dremel';

  const seriesLabel = isProTier ? 'Atölye Serisi' : 'Hobi ve Kompakt Seri';
  const badge = isProTier ? 'Atölye Sınıfı' : 'Hobi Sınıfı';

  return {
    title: `${product.typeName} — ${seriesLabel}`,
    seriesLabel,
    badge,
  };
}
