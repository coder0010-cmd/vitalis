import { create } from 'zustand';
import type {
  CardioScope,
  InspectionMode,
  LoadedMeshInfo,
  NeuroScope,
  VitalisRoute,
} from '../types/vitalis';

interface VitalisState {
  route: VitalisRoute;
  cardioScope: CardioScope;
  neuroScope: NeuroScope;
  inspectionMode: InspectionMode;
  sectionOffset: number; // -1..1
  selectedMesh: LoadedMeshInfo | null;
  selectedRegistryId: string | null;
  isolateSelected: boolean;
  searchQuery: string;

  // Blood circulation simulation
  circulationPlaying: boolean;
  circulationSpeed: number; // 0.35 slow, 1.0 normal
  circulationStepIdx: number; // -1 = continuous flow, >=0 = step-by-step highlight
  activeCircuit: 'both' | 'pulmonary' | 'systemic';

  // Camera triggers
  cameraPreset: { pos: [number, number, number]; target: [number, number, number]; seq: number } | null;

  // Actions
  setRoute: (r: VitalisRoute) => void;
  setCardioScope: (s: CardioScope) => void;
  setNeuroScope: (s: NeuroScope) => void;
  setInspectionMode: (m: InspectionMode) => void;
  setSectionOffset: (v: number) => void;
  selectMesh: (mesh: LoadedMeshInfo | null) => void;
  selectRegistry: (registryId: string | null) => void;
  toggleIsolate: () => void;
  setSearchQuery: (q: string) => void;
  setCirculationPlaying: (v: boolean) => void;
  setCirculationSpeed: (v: number) => void;
  setCirculationStepIdx: (v: number) => void;
  setActiveCircuit: (c: 'both' | 'pulmonary' | 'systemic') => void;
  flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
  resetView: () => void;
}

export const useVitalisStore = create<VitalisState>((set) => ({
  route: 'home',
  cardioScope: 'heart',
  neuroScope: 'brain',
  inspectionMode: 'external',
  sectionOffset: 0,
  selectedMesh: null,
  selectedRegistryId: null,
  isolateSelected: false,
  searchQuery: '',

  circulationPlaying: false,
  circulationSpeed: 1,
  circulationStepIdx: -1,
  activeCircuit: 'both',

  cameraPreset: null,

  setRoute: (route) =>
    set({
      route,
      selectedMesh: null,
      selectedRegistryId: null,
      isolateSelected: false,
      inspectionMode: 'external',
      sectionOffset: 0,
      circulationPlaying: false,
      circulationStepIdx: -1,
      searchQuery: '',
    }),
  setCardioScope: (cardioScope) =>
    set({
      cardioScope,
      selectedMesh: null,
      selectedRegistryId: null,
      isolateSelected: false,
      circulationPlaying: false,
      circulationStepIdx: -1,
    }),
  setNeuroScope: (neuroScope) =>
    set({
      neuroScope,
      selectedMesh: null,
      selectedRegistryId: null,
      isolateSelected: false,
    }),
  setInspectionMode: (inspectionMode) => set({ inspectionMode }),
  setSectionOffset: (sectionOffset) => set({ sectionOffset }),
  selectMesh: (selectedMesh) =>
    set({
      selectedMesh,
      selectedRegistryId: selectedMesh?.registryId ?? null,
      isolateSelected: false,
    }),
  selectRegistry: (selectedRegistryId) => set({ selectedRegistryId }),
  toggleIsolate: () => set((s) => ({ isolateSelected: !s.isolateSelected })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setCirculationPlaying: (circulationPlaying) =>
    set({ circulationPlaying, circulationStepIdx: circulationPlaying ? -1 : -1 }),
  setCirculationSpeed: (circulationSpeed) => set({ circulationSpeed }),
  setCirculationStepIdx: (circulationStepIdx) => set({ circulationStepIdx, circulationPlaying: false }),
  setActiveCircuit: (activeCircuit) => set({ activeCircuit }),
  flyTo: (pos, target) => set((s) => ({ cameraPreset: { pos, target, seq: (s.cameraPreset?.seq ?? 0) + 1 } })),
  resetView: () => set({ selectedMesh: null, selectedRegistryId: null, isolateSelected: false, inspectionMode: 'external', sectionOffset: 0, circulationStepIdx: -1 }),
}));
