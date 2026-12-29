export type VitalisRoute = 'home' | 'cardio' | 'neuro' | 'library' | 'about';

export type VitalisModule = 'cardio' | 'neuro';

export type CardioScope = 'heart' | 'vascular';
export type NeuroScope = 'brain' | 'cerebral-vascular';

export type InspectionMode =
  | 'external'
  | 'transparent'
  | 'coronal' // Anterior cutaway
  | 'sagittal' // Longitudinal
  | 'axial' // Transverse
  | 'valves'
  | 'chambers'
  | 'nuclei'
  | 'ventricles'
  | 'willis';

export type OxygenationType = 'oxygenated' | 'deoxygenated' | 'mixed' | 'neutral';

export type CardioCategory =
  | 'Chambers'
  | 'Valves'
  | 'Septa & Myocardium'
  | 'Coronary Vessels'
  | 'Great Vessels'
  | 'Arterial System'
  | 'Venous System';

export type NeuroCategory =
  | 'Cerebral Lobes & Landmarks'
  | 'Cerebellum'
  | 'Brainstem'
  | 'Deep Internal Structures'
  | 'Ventricular System'
  | 'Cerebral Arterial Supply'
  | 'Venous Sinuses';

export interface AnatomyEntry {
  id: string;
  scientificName: string;
  altNames?: string;
  module: VitalisModule;
  category: CardioCategory | NeuroCategory;
  parent: string;
  meshMatchers: string[]; // case-insensitive substrings matching real GLB node names
  sourceGlb?: 'cardiovascular.glb' | 'nervous.glb' | 'visceral.glb';
  inSourceMesh: boolean;
  oxygenation: OxygenationType;
  location: string;
  originOrInflow: string;
  drainageOrOutflow: string;
  connected: string[];
  description: string;
  clinicalContext?: string;
  reference: string;
  verificationStatus: 'Verified GLB + Reference' | 'Reference Only (Not Segmented in GLB)';
}

export interface LoadedMeshInfo {
  id: string;
  name: string;
  displayName: string;
  sourceGlb: 'cardiovascular.glb' | 'nervous.glb' | 'visceral.glb';
  module: VitalisModule;
  subGroup:
    | 'heart-chamber'
    | 'heart-valve'
    | 'heart-papillary'
    | 'heart-coronary'
    | 'heart-great-vessel'
    | 'systemic-artery'
    | 'systemic-vein'
    | 'cerebral-artery'
    | 'cerebral-vein'
    | 'brain-lobe'
    | 'brain-cerebellum'
    | 'brain-stem'
    | 'brain-internal'
    | 'brain-ventricle'
    | 'brain-gland'
    | 'other-nerve';
  oxygenation: OxygenationType;
  registryId: string | null;
  center: [number, number, number];
  size: [number, number, number];
}

export interface CirculationWaypoint {
  id: string;
  label: string;
  circuit: 'pulmonary' | 'systemic';
  oxygenation: 'oxygenated' | 'deoxygenated' | 'transition';
  meshMatcher?: string; // anchors waypoint directly to real GLB mesh center if found
  fallbackPos: [number, number, number]; // used only for conceptual capillary bed loops
  isConceptualCapillary?: boolean;
  note: string;
}
