export type HardwareId =
  | 'dowel_8x40'
  | 'dowel_10x50'
  | 'screw_45x50'
  | 'screw_m8x80'
  | 'screw_5x50'
  | 'figure8_fastener'
  | 'screw_35x16'
  | 'cam_lock'
  | 'corner_bracket'
  | 'wall_anchor_kit'
  | 'felt_pad'
  | 'wood_glue'
  | 'shelf_pin';

export type ToolId =
  | 'dowel_drill_8mm'
  | 'dowel_drill_10mm'
  | 'square_ruler'
  | 'tape_measure'
  | 'rubber_mallet'
  | 'phillips_ph2'
  | 'cordless_drill'
  | 'allen_key_4mm'
  | 'bar_clamp'
  | 'forstner_bit_18mm';

export type LoupeType =
  | 'none'
  | 'miter_cut_45'
  | 'dowel_joint'
  | 'diagonal_check'
  | 'corner_brace_screw'
  | 'figure8_fastener'
  | 'two_person_flip';

export interface PartBox3D {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  isBrace?: boolean;
}

export interface ManualPart {
  id: number;
  code: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  box: PartBox3D;
}

export interface ManualStep {
  stepNumber: number;
  title: string;
  instruction: string;
  visiblePartIds: number[];
  focusPartIds: number[];
  hardwareUsed?: {id: HardwareId; qty: number}[];
  toolsUsed?: ToolId[];
  loupeType?: LoupeType;
  loupeLabel?: string;
  upsideDown?: boolean;
  showDiagonals?: boolean;
  safetyNote?: string;
}

export interface TalasManualInput {
  sku: string;
  name: string;
  subtitle?: string;
  brandName?: string;
  material: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  assemblyMinutes: number;
  personsRequired: 1 | 2;
  safetyWarning: string;
  prepChecklist: string[];
  parts: ManualPart[];
  hardware: {id: HardwareId; qty: number; customCode?: string}[];
  tools: ToolId[];
  steps: ManualStep[];
  /** Varsayılan: montaj kitapçığı */
  guideKind?: 'montaj' | 'tasarim';
  designBullets?: string[];
}

export interface EngineOptions {
  style?: 'ikea_line' | 'ikea_mono' | 'atelier_tint';
  calloutSize?: 'lg' | 'xl' | 'xxl';
  orientation?: 'portrait' | 'landscape';
}