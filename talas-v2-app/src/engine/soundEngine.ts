// Procedural Web Audio API tactile workshop sound synthesizer (zero external audio files)
class WorkshopSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playSelect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playLatch(locked: boolean) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(locked ? 210 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(locked ? 130 : 390, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playSuccess() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [440, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(0.055, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.25);
    });
  }

  playWarning() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.11].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now + offset);
      gain.gain.setValueAtTime(0.065, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  /**
   * Gentle, realistic procedural woodworking machine spin-up, wood-cut resonance, and safe coast-down.
   * Calibrated to be pleasant and non-fatiguing.
   */
  playMachineOperationCycle(durationSec = 5.2) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const end = now + durationSec;

    // 1. Induction motor smooth hum (sawtooth filtered through warm lowpass)
    const motorOsc = ctx.createOscillator();
    const motorFilter = ctx.createBiquadFilter();
    const motorGain = ctx.createGain();

    motorOsc.type = 'sawtooth';
    motorOsc.frequency.setValueAtTime(75, now);
    motorOsc.frequency.exponentialRampToValueAtTime(215, now + 0.95);
    motorOsc.frequency.setValueAtTime(215, now + durationSec - 1.1);
    motorOsc.frequency.exponentialRampToValueAtTime(62, end);

    motorFilter.type = 'lowpass';
    motorFilter.frequency.setValueAtTime(340, now);
    motorFilter.frequency.linearRampToValueAtTime(720, now + 1.1);
    motorFilter.frequency.setValueAtTime(640, now + durationSec - 1.1);
    motorFilter.frequency.linearRampToValueAtTime(220, end);

    motorGain.gain.setValueAtTime(0.001, now);
    motorGain.gain.linearRampToValueAtTime(0.045, now + 0.7);
    motorGain.gain.setValueAtTime(0.042, now + durationSec - 1.0);
    motorGain.gain.exponentialRampToValueAtTime(0.0008, end);

    motorOsc.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(ctx.destination);
    motorOsc.start(now);
    motorOsc.stop(end + 0.05);

    // 2. Subtle wood-cutting resonance during middle contact window
    const cutStart = now + 1.35;
    const cutEnd = now + durationSec - 1.35;
    if (cutEnd > cutStart + 0.3) {
      const cutOsc = ctx.createOscillator();
      const cutFilter = ctx.createBiquadFilter();
      const cutGain = ctx.createGain();

      cutOsc.type = 'triangle';
      cutOsc.frequency.setValueAtTime(420, cutStart);
      cutOsc.frequency.linearRampToValueAtTime(390, cutEnd);

      cutFilter.type = 'bandpass';
      cutFilter.frequency.setValueAtTime(950, cutStart);
      cutFilter.Q.setValueAtTime(2.2, cutStart);

      cutGain.gain.setValueAtTime(0.001, cutStart);
      cutGain.gain.linearRampToValueAtTime(0.032, cutStart + 0.25);
      cutGain.gain.setValueAtTime(0.03, cutEnd - 0.25);
      cutGain.gain.exponentialRampToValueAtTime(0.0008, cutEnd);

      cutOsc.connect(cutFilter);
      cutFilter.connect(cutGain);
      cutGain.connect(ctx.destination);
      cutOsc.start(cutStart);
      cutOsc.stop(cutEnd + 0.05);
    }
  }
}

export const soundEngine = new WorkshopSoundEngine();
