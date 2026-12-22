// TALAŞ Mechanical Kinematics & Constraints Engine
export function clampMotion(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function computeEffectiveCutDepth(bladeHeightMm, tiltDeg) {
  const rad = (tiltDeg * Math.PI) / 180;
  return Math.round(bladeHeightMm * Math.cos(rad));
}

export function computeMaxFenceReach(tableExtensionMm) {
  return Math.min(545, 280 + tableExtensionMm);
}
