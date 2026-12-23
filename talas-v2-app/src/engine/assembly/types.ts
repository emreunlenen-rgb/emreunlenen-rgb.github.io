import type {FurnitureModel, FurniturePart, WoodSpeciesId} from '../../data/furnitureCatalog';

export type ValidationLevel = 'verified' | 'needs_review' | 'missing_data';

export type GrainDirection = 'along_x' | 'along_y' | 'along_z';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PartInstance {
  id: string;
  partCode: string;
  label: string;
  quantityIndex: number;
  size: {x: number; y: number; z: number};
  position: Vec3;
  rotation: Vec3;
  grain: GrainDirection;
  materialKey: WoodSpeciesId | 'brace';
  explodeDir: Vec3;
  explodeDistanceMm: number;
  appearsInStep: number;
  dependencies: string[];
  connectionNote: string;
  validation: ValidationLevel;
}

export type JoineryKind =
  | 'dowel'
  | 'screw'
  | 'table_connector'
  | 'glue_surface'
  | 'corner_block'
  | 'unknown';

export interface FastenerRef {
  id: string;
  kind: JoineryKind;
  description: string;
  hostPartId: string;
  verified: boolean;
}

export interface AssemblyStepDef {
  index: number;
  title: string;
  summary: string;
  partIds: string[];
  toolIds: string[];
  camera: {target: Vec3; distMm: number; azimuth: number; elevation: number};
  highlightPartIds: string[];
  safetyNotes?: string[];
}

export interface AssemblyProject {
  schemaVersion: 1;
  furnitureId: string;
  furnitureCode: string;
  name: string;
  projectVersion: string;
  units: 'mm';
  source: FurnitureModel;
  dims: FurnitureModel['dims'];
  instances: PartInstance[];
  steps: AssemblyStepDef[];
  tools: string[];
  hardware: string[];
  fasteners: FastenerRef[];
  safety: string;
  validation: {
    ok: boolean;
    messages: string[];
    cyclicDependency: boolean;
  };
  generatedAt: string;
}

export interface ExportFormatId {
  id:
    | 'pdf'
    | 'html'
    | 'png'
    | 'svg'
    | 'glb'
    | 'mp4'
    | 'csv'
    | 'xlsx'
    | 'json'
    | 'zip';
  label: string;
  supported: boolean;
  note?: string;
}

export interface FurnitureCompatibility {
  furnitureId: string;
  code: string;
  name: string;
  status: 'full' | 'missing_joinery' | 'missing_geometry' | 'manual_review' | 'unsupported';
  detail: string;
}

export type {FurnitureModel, FurniturePart};