// TALAŞ Safety Guard Module — all simulations initialize de-energized
export const DEFAULT_SAFETY_STATE = Object.freeze({
  powerOn: false,
  deEnergizedVerified: true,
  disclaimer: 'Bu dijital eğitim modülü güvenlik farkındalığı içindir; gerçek makine kullanım sertifikası veya yetkinlik belgesi yerine geçmez.',
});

export function validateSafeOperation(state) {
  const warnings = [];
  if (state.guardRaisedDeg > 2) {
    warnings.push('Üst şeffaf bıçak koruyucu kapalı konumda (0°) olmalıdır.');
  }
  if (!state.fenceLocked) {
    warnings.push('Paralel dayama kesim öncesinde kilitlenmelidir.');
  }
  if (state.fencePositionMm < 120 && state.pushStickDocked) {
    warnings.push('120 mm altındaki dar kesimlerde itme çubuğu kullanılmalıdır.');
  }
  return { safe: warnings.length === 0, warnings };
}
