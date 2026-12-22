// TALAŞ Universal Multi-Device Operation Simulation Engine (All 108 Devices)
export const SIMULATION_PROFILES = {
  rotary_blade_feed: {
    archetype: 'rotary_blade_feed',
    labelTr: 'Dairesel Bıçak Kesim Simülasyonu',
    actionVerbTr: 'Kesimi Başlat',
    durationSec: 5.4,
    spinupSec: 1.0,
    spindownSec: 1.1,
    peakAngularSpeed: 32,
  },
  continuous_band_feed: {
    archetype: 'continuous_band_feed',
    labelTr: 'Sürekli Şerit / Bant Hareketi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 5.0,
    spinupSec: 0.9,
    spindownSec: 1.0,
    peakAngularSpeed: 24,
  },
  reciprocating_stroke: {
    archetype: 'reciprocating_stroke',
    labelTr: 'İleri-Geri Strok Kesimi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.5,
    spinupSec: 0.6,
    spindownSec: 0.7,
    peakAngularSpeed: 38,
  },
  high_speed_spindle: {
    archetype: 'high_speed_spindle',
    labelTr: 'Yüksek Devirli Mil ve Dalma Hareketi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.8,
    spinupSec: 0.8,
    spindownSec: 0.9,
    peakAngularSpeed: 42,
  },
  rotary_drum_feed: {
    archetype: 'rotary_drum_feed',
    labelTr: 'Bıçak Tamburu ve Otomatik Besleme',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 5.2,
    spinupSec: 1.1,
    spindownSec: 1.1,
    peakAngularSpeed: 30,
  },
  orbital_surface: {
    archetype: 'orbital_surface',
    labelTr: 'Yörüngesel Yüzey Zımparalama',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.2,
    spinupSec: 0.5,
    spindownSec: 0.6,
    peakAngularSpeed: 28,
  },
  airflow_pneumatic: {
    archetype: 'airflow_pneumatic',
    labelTr: 'Hava Akışı ve Basınç Simülasyonu',
    actionVerbTr: 'Sistemi Çalıştır',
    durationSec: 4.6,
    spinupSec: 0.9,
    spindownSec: 0.9,
    peakAngularSpeed: 26,
  },
  fastener_impulse: {
    archetype: 'fastener_impulse',
    labelTr: 'Emniyet Burunlu Sabitleme Döngüsü',
    actionVerbTr: 'Atış Döngüsünü İzle',
    durationSec: 3.4,
    spinupSec: 0.4,
    spindownSec: 0.5,
    peakAngularSpeed: 16,
  },
  precision_instrument: {
    archetype: 'precision_instrument',
    labelTr: 'Hassas Ölçüm / El Aleti Hareketi',
    actionVerbTr: 'Hareketi Göster',
    durationSec: 4.0,
    spinupSec: 0.3,
    spindownSec: 0.3,
    peakAngularSpeed: 8,
  },
};

export function resolveSimulationProfile(typeSlug) {
  if (/tezgah-testeresi|gonye-testeresi|daire-testere|dalma-testere|avuc-taslama|sulu-bileme/.test(typeSlug)) {
    return SIMULATION_PROFILES.rotary_blade_feed;
  }
  if (/serit-testere|bant-ve-disk|bant-zimpara|zincir-testere/.test(typeSlug)) {
    return SIMULATION_PROFILES.continuous_band_feed;
  }
  if (/kil-testere|dekupaj|tilki-kuyrugu|salinimli-cok-amacli/.test(typeSlug)) {
    return SIMULATION_PROFILES.reciprocating_stroke;
  }
  if (/freze|matkap|vidalama|gravur/.test(typeSlug)) {
    return SIMULATION_PROFILES.high_speed_spindle;
  }
  if (/planya|kalinlik|tornasi/.test(typeSlug)) {
    return SIMULATION_PROFILES.rotary_drum_feed;
  }
  if (/eksantrik|titresimli|delta|salinimli-silindir/.test(typeSlug)) {
    return SIMULATION_PROFILES.orbital_surface;
  }
  if (/talas-emis|supurge|filtreleme|kompresor|puskurtme|sicak-hava|yikama|kul-supurgesi/.test(typeSlug)) {
    return SIMULATION_PROFILES.airflow_pneumatic;
  }
  if (/civi-tabancasi|zimba-tabancasi|tutkal-tabancasi/.test(typeSlug)) {
    return SIMULATION_PROFILES.fastener_impulse;
  }
  return SIMULATION_PROFILES.precision_instrument;
}

export class MachineSimulationEngine {
  constructor(profile) {
    this.profile = profile;
    this.running = false;
    this.elapsedSec = 0;
    this.phase = 'idle';
  }
  start() {
    this.running = true;
    this.elapsedSec = 0;
    this.phase = 'spinup';
  }
  stop() {
    this.running = false;
    this.elapsedSec = 0;
    this.phase = 'idle';
  }
  step(deltaSec) {
    if (!this.running) {
      return {
        running: false,
        phase: this.phase,
        normalizedProgress: this.phase === 'complete' ? 1 : 0,
        motorSpeedFactor: 0,
      };
    }
    const dt = Math.min(Math.max(deltaSec, 0), 0.05);
    this.elapsedSec += dt;
    const { durationSec, spinupSec, spindownSec } = this.profile;
    const opEnd = Math.max(spinupSec + 0.5, durationSec - spindownSec);
    let motorSpeedFactor = 0;
    if (this.elapsedSec < spinupSec) {
      this.phase = 'spinup';
      const t = this.elapsedSec / spinupSec;
      motorSpeedFactor = 1 - Math.pow(1 - t, 3);
    } else if (this.elapsedSec < opEnd) {
      this.phase = 'operating';
      motorSpeedFactor = 1;
    } else if (this.elapsedSec < durationSec) {
      this.phase = 'spindown';
      const t = (this.elapsedSec - opEnd) / spindownSec;
      motorSpeedFactor = Math.max(0, Math.pow(1 - t, 2));
    } else {
      this.phase = 'complete';
      this.running = false;
      motorSpeedFactor = 0;
    }
    return {
      running: this.running,
      phase: this.phase,
      normalizedProgress: Math.min(1, this.elapsedSec / durationSec),
      motorSpeedFactor,
    };
  }
}
