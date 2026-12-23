import type {ProductEntry} from '../data/catalog';

export type SimulationArchetype =
  | 'rotary_blade_feed'
  | 'continuous_band_feed'
  | 'reciprocating_stroke'
  | 'high_speed_spindle'
  | 'rotary_drum_feed'
  | 'orbital_surface'
  | 'airflow_pneumatic'
  | 'fastener_impulse'
  | 'precision_instrument';

export type SimulationPhase = 'idle' | 'spinup' | 'operating' | 'spindown' | 'complete';

export interface SafetyInterlockResult {
  allowed: boolean;
  reasons: string[];
}

export interface SimulationProfile {
  archetype: SimulationArchetype;
  labelTr: string;
  actionVerbTr: string;
  durationSec: number;
  spinupSec: number;
  spindownSec: number;
  peakAngularSpeed: number; // rad/s visual speed
  emitsParticles: boolean;
  particleKind: 'sawdust' | 'chips' | 'fine_dust' | 'airflow' | 'none';
  audioProfile: 'saw' | 'router' | 'planer' | 'sander' | 'vacuum' | 'impulse' | 'manual';
  descriptionTr: string;
}

export interface SimulationFrame {
  running: boolean;
  phase: SimulationPhase;
  elapsedSec: number;
  normalizedProgress: number; // 0..1 overall
  operationProgress: number; // 0..1 during active cut/operation phase
  motorSpeedFactor: number; // 0..1 smooth ramp
  particleIntensity: number; // 0..1 during material contact
}

const ARCHETYPE_PROFILES: Record<SimulationArchetype, SimulationProfile> = {
  rotary_blade_feed: {
    archetype: 'rotary_blade_feed',
    labelTr: 'Dairesel Bıçak Kesim Simülasyonu',
    actionVerbTr: 'Kesimi Başlat',
    durationSec: 5.4,
    spinupSec: 1.0,
    spindownSec: 1.1,
    peakAngularSpeed: 32,
    emitsParticles: true,
    particleKind: 'sawdust',
    audioProfile: 'saw',
    descriptionTr: 'Bıçak devirlenir, iş parçası kılavuz boyunca ilerler, üst koruyucu parçayla yükselir ve talaş emiş portuna yönlenir.',
  },
  continuous_band_feed: {
    archetype: 'continuous_band_feed',
    labelTr: 'Sürekli Şerit / Bant Hareketi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 5.0,
    spinupSec: 0.9,
    spindownSec: 1.0,
    peakAngularSpeed: 24,
    emitsParticles: true,
    particleKind: 'sawdust',
    audioProfile: 'saw',
    descriptionTr: 'Kasnaklar senkron döner, şerit veya bant gerilim altında kesintisiz hareket eder.',
  },
  reciprocating_stroke: {
    archetype: 'reciprocating_stroke',
    labelTr: 'İleri-Geri Strok Kesimi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.5,
    spinupSec: 0.6,
    spindownSec: 0.7,
    peakAngularSpeed: 38,
    emitsParticles: true,
    particleKind: 'sawdust',
    audioProfile: 'saw',
    descriptionTr: 'Bıçak ekseni yüksek frekanslı dikey veya yatay strok yaparak iş parçasını biçimlendirir.',
  },
  high_speed_spindle: {
    archetype: 'high_speed_spindle',
    labelTr: 'Yüksek Devirli Mil ve Dalma Hareketi',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.8,
    spinupSec: 0.8,
    spindownSec: 0.9,
    peakAngularSpeed: 42,
    emitsParticles: true,
    particleKind: 'chips',
    audioProfile: 'router',
    descriptionTr: 'Pens mili yüksek devire ulaşır ve ayarlanan derinlik stoperine kadar kontrollü dalma uygular.',
  },
  rotary_drum_feed: {
    archetype: 'rotary_drum_feed',
    labelTr: 'Bıçak Tamburu ve Otomatik Besleme',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 5.2,
    spinupSec: 1.1,
    spindownSec: 1.1,
    peakAngularSpeed: 30,
    emitsParticles: true,
    particleKind: 'chips',
    audioProfile: 'planer',
    descriptionTr: 'Silindirik bıçak tamburu sabit hızda dönerken kereste yüzeyi pürüzsüz talaş kaldırarak ilerler.',
  },
  orbital_surface: {
    archetype: 'orbital_surface',
    labelTr: 'Yörüngesel Yüzey Zımparalama',
    actionVerbTr: 'Çalıştır ve İzle',
    durationSec: 4.2,
    spinupSec: 0.5,
    spindownSec: 0.6,
    peakAngularSpeed: 28,
    emitsParticles: true,
    particleKind: 'fine_dust',
    audioProfile: 'sander',
    descriptionTr: 'Taban yörüngesel titreşim yaparak ahşap lifleri üzerinde dairesel iz bırakmadan pürüzsüzleştirir.',
  },
  airflow_pneumatic: {
    archetype: 'airflow_pneumatic',
    labelTr: 'Hava Akışı ve Basınç Simülasyonu',
    actionVerbTr: 'Sistemi Çalıştır',
    durationSec: 4.6,
    spinupSec: 0.9,
    spindownSec: 0.9,
    peakAngularSpeed: 26,
    emitsParticles: true,
    particleKind: 'airflow',
    audioProfile: 'vacuum',
    descriptionTr: 'Türbin veya kompresör hava akışını başlatarak filtreleme, emiş veya püskürtme hattını canlandırır.',
  },
  fastener_impulse: {
    archetype: 'fastener_impulse',
    labelTr: 'Emniyet Burunlu Sabitleme Döngüsü',
    actionVerbTr: 'Atış Döngüsünü İzle',
    durationSec: 3.4,
    spinupSec: 0.4,
    spindownSec: 0.5,
    peakAngularSpeed: 16,
    emitsParticles: false,
    particleKind: 'none',
    audioProfile: 'impulse',
    descriptionTr: 'Emniyet burnu ahşaba basıldığında tetik kilidi açılır ve çivi/zımba kontrollü derinlikte sürülür.',
  },
  precision_instrument: {
    archetype: 'precision_instrument',
    labelTr: 'Hassas Ölçüm / El Aleti Hareketi',
    actionVerbTr: 'Hareketi Göster',
    durationSec: 4.0,
    spinupSec: 0.3,
    spindownSec: 0.3,
    peakAngularSpeed: 8,
    emitsParticles: false,
    particleKind: 'none',
    audioProfile: 'manual',
    descriptionTr: 'Çene, lazer hattı veya kesici ağız iş parçası üzerinde doğru tutuş ve ölçüm hareketini canlandırır.',
  },
};

export function resolveSimulationProfile(productOrTypeSlug: string | ProductEntry): SimulationProfile {
  const slug = typeof productOrTypeSlug === 'string' ? productOrTypeSlug : productOrTypeSlug.typeSlug;

  if (
    /tezgah-testeresi|gonye-testeresi|daire-testere|dalma-testere|avuc-taslama|sulu-bileme/.test(slug)
  ) {
    return ARCHETYPE_PROFILES.rotary_blade_feed;
  }
  if (/serit-testere|bant-ve-disk|bant-zimpara|zincir-testere/.test(slug)) {
    return ARCHETYPE_PROFILES.continuous_band_feed;
  }
  if (/kil-testere|dekupaj|tilki-kuyrugu|salinimli-cok-amacli/.test(slug)) {
    return ARCHETYPE_PROFILES.reciprocating_stroke;
  }
  if (/freze|matkap|vidalama|gravur/.test(slug)) {
    return ARCHETYPE_PROFILES.high_speed_spindle;
  }
  if (/planya|kalinlik|tornasi/.test(slug)) {
    return ARCHETYPE_PROFILES.rotary_drum_feed;
  }
  if (/eksantrik|titresimli|delta|salinimli-silindir/.test(slug)) {
    return ARCHETYPE_PROFILES.orbital_surface;
  }
  if (/talas-emis|supurge|filtreleme|kompresor|puskurtme|sicak-hava|yikama|kul-supurgesi/.test(slug)) {
    return ARCHETYPE_PROFILES.airflow_pneumatic;
  }
  if (/civi-tabancasi|zimba-tabancasi|tutkal-tabancasi/.test(slug)) {
    return ARCHETYPE_PROFILES.fastener_impulse;
  }
  return ARCHETYPE_PROFILES.precision_instrument;
}

/**
 * Reusable frame-rate independent universal machine operation timeline controller.
 * Drives spin-up, workpiece feed / active cutting, particle intensity, and safe spin-down
 * identically across all 108 workshop machines.
 */
export class MachineSimulationEngine {
  readonly profile: SimulationProfile;
  private running = false;
  private elapsedSec = 0;
  private phase: SimulationPhase = 'idle';

  constructor(profile: SimulationProfile) {
    this.profile = profile;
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

  isRunning(): boolean {
    return this.running;
  }

  step(deltaSec: number): SimulationFrame {
    if (!this.running) {
      return {
        running: false,
        phase: this.phase,
        elapsedSec: this.elapsedSec,
        normalizedProgress: this.phase === 'complete' ? 1 : 0,
        operationProgress: this.phase === 'complete' ? 1 : 0,
        motorSpeedFactor: 0,
        particleIntensity: 0,
      };
    }

    const dt = Math.min(Math.max(deltaSec, 0), 0.05);
    this.elapsedSec += dt;

    const {durationSec, spinupSec, spindownSec} = this.profile;
    const opStart = spinupSec;
    const opEnd = Math.max(opStart + 0.5, durationSec - spindownSec);
    const opDuration = opEnd - opStart;

    let motorSpeedFactor = 0;
    let operationProgress = 0;
    let particleIntensity = 0;

    if (this.elapsedSec < opStart) {
      this.phase = 'spinup';
      const t = this.elapsedSec / spinupSec;
      motorSpeedFactor = 1 - Math.pow(1 - t, 3); // smooth ease-out spinup
    } else if (this.elapsedSec < opEnd) {
      this.phase = 'operating';
      motorSpeedFactor = 1;
      operationProgress = (this.elapsedSec - opStart) / opDuration;
      // Active material engagement between 14% and 86% of feed travel
      if (operationProgress > 0.14 && operationProgress < 0.86) {
        const contactEnv = Math.sin(((operationProgress - 0.14) / 0.72) * Math.PI);
        particleIntensity = Math.max(0, Math.min(1, contactEnv * 1.15));
      }
    } else if (this.elapsedSec < durationSec) {
      this.phase = 'spindown';
      operationProgress = 1;
      const t = (this.elapsedSec - opEnd) / spindownSec;
      motorSpeedFactor = Math.max(0, Math.pow(1 - t, 2));
    } else {
      this.phase = 'complete';
      this.running = false;
      operationProgress = 1;
      motorSpeedFactor = 0;
    }

    return {
      running: this.running,
      phase: this.phase,
      elapsedSec: this.elapsedSec,
      normalizedProgress: Math.min(1, this.elapsedSec / durationSec),
      operationProgress,
      motorSpeedFactor,
      particleIntensity,
    };
  }
}
