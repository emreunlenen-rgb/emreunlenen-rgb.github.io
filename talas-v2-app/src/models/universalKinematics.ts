import * as THREE from 'three';
import type {UniversalMachineState} from '../data/universalCurriculum';
import type {SimulationArchetype, SimulationFrame} from '../engine/machineSimulationEngine';
import type {BuilderGroups, CustomAnimator} from './geometryHelpers';

/**
 * Default kinematic mapper for all universal devices when a type builder does not supply its own animator.
 * Maps the 3 right-panel sliders + guard to visible group transforms and simulation spin.
 */
export function createDefaultUniversalAnimator(
  archetype: SimulationArchetype,
  groups: BuilderGroups
): CustomAnimator {
  const {
    activeHeadPivot,
    activeSpinner,
    guardPivot,
    guideGroup,
    primaryAdjustGroup,
    secondaryAdjustGroup,
    tiltAssembly,
  } = groups;

  let spinAngle = 0;

  return (state, dt, simFrame, workpieceGroup, boardOffcut) => {
    const primaryNorm = THREE.MathUtils.clamp(state.primaryParam / 100, 0, 1);
    const secondaryNorm = THREE.MathUtils.clamp(state.secondaryParam / 45, 0, 1);
    const guideNorm = THREE.MathUtils.clamp(state.guideParam / 100, 0, 1);
    const guardNorm = THREE.MathUtils.clamp(state.guardRaisedDeg / 45, 0, 1);

    const running = Boolean(simFrame?.running);
    const speed = simFrame?.motorSpeedFactor ?? 0;
    const op = simFrame?.operationProgress ?? 0;

    if (running && speed > 0.05) {
      const spinRate =
        archetype === 'reciprocating_stroke'
          ? 9
          : archetype === 'high_speed_spindle'
            ? 22
            : archetype === 'orbital_surface'
              ? 6
              : archetype === 'continuous_band_feed'
                ? 5
                : archetype === 'airflow_pneumatic'
                  ? 4
                  : 14;
      spinAngle += dt * spinRate * speed * (archetype === 'reciprocating_stroke' ? (Math.sin(Date.now() * 0.02) > 0 ? 1 : -0.35) : 1);
    }

    activeSpinner.rotation.set(
      archetype === 'rotary_drum_feed' || archetype === 'orbital_surface' ? spinAngle : 0,
      archetype === 'continuous_band_feed' ? spinAngle * 0.35 : 0,
      archetype === 'rotary_blade_feed' ||
        archetype === 'high_speed_spindle' ||
        archetype === 'precision_instrument'
        ? spinAngle
        : 0
    );

    if (archetype === 'reciprocating_stroke') {
      activeHeadPivot.position.y = 0.04 + Math.sin(spinAngle * 2.2) * 0.028 * (0.35 + primaryNorm);
    } else if (archetype === 'rotary_blade_feed' || archetype === 'high_speed_spindle') {
      activeHeadPivot.position.y = 0.02 + primaryNorm * 0.11;
      tiltAssembly.rotation.z = THREE.MathUtils.degToRad(state.secondaryParam);
      activeHeadPivot.rotation.z = tiltAssembly.rotation.z;
    } else if (archetype === 'rotary_drum_feed') {
      activeHeadPivot.position.y = 0.03 + primaryNorm * 0.08;
    } else if (archetype === 'airflow_pneumatic') {
      activeHeadPivot.position.y = 0.02 + primaryNorm * 0.05;
    } else if (archetype === 'fastener_impulse') {
      activeHeadPivot.position.z = running && op > 0.2 && op < 0.35 ? -0.02 : 0;
    } else {
      activeHeadPivot.position.y = primaryNorm * 0.06;
    }

    guardPivot.rotation.x = -THREE.MathUtils.degToRad(state.guardRaisedDeg);
    const guardLift = guardNorm * 0.12;
    guardPivot.position.y = guardLift;
    if (running && archetype === 'rotary_blade_feed' && op > 0.15) {
      guardPivot.rotation.x = -THREE.MathUtils.degToRad(Math.min(28, state.guardRaisedDeg + op * 18));
    }

    guideGroup.position.x = (guideNorm - 0.5) * 0.32;
    if (!state.guideLocked) {
      guideGroup.position.x += Math.sin(spinAngle * 0.4) * 0.004;
    }

    primaryAdjustGroup.rotation.z = primaryNorm * 0.9;
    secondaryAdjustGroup.rotation.x = secondaryNorm * 0.55;

    if (running && simFrame && simFrame.particleIntensity > 0.08 && workpieceGroup) {
      workpieceGroup.visible = true;
      const feed = op * 0.18;
      boardOffcut.position.x = -0.05 - feed;
      workpieceGroup.position.z = feed * 0.12;
    } else if (workpieceGroup) {
      workpieceGroup.visible = false;
    }
  };
}