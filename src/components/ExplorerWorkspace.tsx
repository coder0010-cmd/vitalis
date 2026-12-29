import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Info,
  Layers,
  PanelLeft,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ANATOMY_REGISTRY,
  PULMONARY_PATHWAY,
  SYSTEMIC_PATHWAY,
} from '../data/anatomyRegistry';
import { useVitalisStore } from '../store/useVitalisStore';
import type {
  AnatomyEntry,
  InspectionMode,
  LoadedMeshInfo,
  VitalisModule,
} from '../types/vitalis';
import { VitalisViewport3D } from './three/VitalisViewport3D';

interface ExplorerWorkspaceProps {
  module: VitalisModule;
}

const CAMERA_PRESETS: Array<{ label: string; pos: [number, number, number] }> = [
  { label: 'Front', pos: [0, 0.08, 1] },
  { label: 'Back', pos: [0, 0.08, -1] },
  { label: 'Left', pos: [1, 0.08, 0] },
  { label: 'Right', pos: [-1, 0.08, 0] },
  { label: 'Superior', pos: [0, 1, 0.08] },
  { label: 'Inferior', pos: [0, -1, 0.08] },
];

const CARDIO_MODES: Array<{ id: InspectionMode; label: string }> = [
  { id: 'external', label: 'External' },
  { id: 'transparent', label: 'Transparent' },
  { id: 'coronal', label: 'Cutaway' },
  { id: 'sagittal', label: 'Long.' },
  { id: 'axial', label: 'Trans.' },
  { id: 'valves', label: 'Valves' },
  { id: 'chambers', label: 'Chambers' },
];

const NEURO_MODES: Array<{ id: InspectionMode; label: string }> = [
  { id: 'external', label: 'External' },
  { id: 'transparent', label: 'Transparent' },
  { id: 'sagittal', label: 'Sagittal' },
  { id: 'coronal', label: 'Coronal' },
  { id: 'axial', label: 'Axial' },
  { id: 'nuclei', label: 'Deep Nuclei' },
  { id: 'ventricles', label: 'Ventricles' },
  { id: 'willis', label: 'Circle of Willis' },
];

function OxyBadge({ oxygenation }: { oxygenation: string }) {
  if (oxygenation === 'oxygenated') {
    return (
      <span className="rounded-md bg-[#e04856]/15 px-2 py-0.5 font-mono-sci text-[10px] text-[#f88a95]">
        Oxygenated
      </span>
    );
  }
  if (oxygenation === 'deoxygenated') {
    return (
      <span className="rounded-md bg-[#3b82f6]/15 px-2 py-0.5 font-mono-sci text-[10px] text-[#93c5fd]">
        Deoxygenated
      </span>
    );
  }
  if (oxygenation === 'mixed' || oxygenation === 'transition') {
    return (
      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono-sci text-[10px] text-amber-300">
        {oxygenation === 'transition' ? 'Gas Exchange' : 'Mixed'}
      </span>
    );
  }
  return (
    <span className="rounded-md bg-[#38bdf8]/15 px-2 py-0.5 font-mono-sci text-[10px] text-[#7dd3fc]">
      Neural / Tissue
    </span>
  );
}

export function ExplorerWorkspace({ module }: ExplorerWorkspaceProps) {
  const [catalog, setCatalog] = useState<LoadedMeshInfo[]>([]);
  const [statusMsg, setStatusMsg] = useState('Initializing WebGL viewport…');
  const [ready, setReady] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'left' | 'right'>('none');
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});

  const cardioScope = useVitalisStore((s) => s.cardioScope);
  const neuroScope = useVitalisStore((s) => s.neuroScope);
  const inspectionMode = useVitalisStore((s) => s.inspectionMode);
  const sectionOffset = useVitalisStore((s) => s.sectionOffset);
  const selectedMesh = useVitalisStore((s) => s.selectedMesh);
  const selectedRegistryId = useVitalisStore((s) => s.selectedRegistryId);
  const isolateSelected = useVitalisStore((s) => s.isolateSelected);
  const searchQuery = useVitalisStore((s) => s.searchQuery);
  const circulationPlaying = useVitalisStore((s) => s.circulationPlaying);
  const circulationSpeed = useVitalisStore((s) => s.circulationSpeed);
  const circulationStepIdx = useVitalisStore((s) => s.circulationStepIdx);
  const activeCircuit = useVitalisStore((s) => s.activeCircuit);

  const setCardioScope = useVitalisStore((s) => s.setCardioScope);
  const setNeuroScope = useVitalisStore((s) => s.setNeuroScope);
  const setInspectionMode = useVitalisStore((s) => s.setInspectionMode);
  const setSectionOffset = useVitalisStore((s) => s.setSectionOffset);
  const selectMesh = useVitalisStore((s) => s.selectMesh);
  const selectRegistry = useVitalisStore((s) => s.selectRegistry);
  const toggleIsolate = useVitalisStore((s) => s.toggleIsolate);
  const setSearchQuery = useVitalisStore((s) => s.setSearchQuery);
  const setCirculationPlaying = useVitalisStore((s) => s.setCirculationPlaying);
  const setCirculationSpeed = useVitalisStore((s) => s.setCirculationSpeed);
  const setCirculationStepIdx = useVitalisStore((s) => s.setCirculationStepIdx);
  const setActiveCircuit = useVitalisStore((s) => s.setActiveCircuit);
  const flyTo = useVitalisStore((s) => s.flyTo);
  const resetView = useVitalisStore((s) => s.resetView);

  const moduleEntries = useMemo(
    () => ANATOMY_REGISTRY.filter((e) => e.module === module),
    [module],
  );

  const meshCountByReg = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of catalog) {
      if (!item.registryId) continue;
      m.set(item.registryId, (m.get(item.registryId) ?? 0) + 1);
    }
    return m;
  }, [catalog]);

  const groupedHierarchy = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, AnatomyEntry[]>();
    for (const entry of moduleEntries) {
      if (
        q &&
        !entry.scientificName.toLowerCase().includes(q) &&
        !entry.category.toLowerCase().includes(q) &&
        !(entry.altNames?.toLowerCase().includes(q) ?? false)
      ) {
        continue;
      }
      const arr = map.get(entry.category) ?? [];
      arr.push(entry);
      map.set(entry.category, arr);
    }
    return Array.from(map.entries());
  }, [moduleEntries, searchQuery]);

  const matchedRawMeshes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return catalog.filter((m) => m.displayName.toLowerCase().includes(q)).slice(0, 14);
  }, [catalog, searchQuery]);

  const activeRegistry: AnatomyEntry | null = useMemo(() => {
    const id = selectedMesh?.registryId ?? selectedRegistryId;
    if (!id) return null;
    return ANATOMY_REGISTRY.find((e) => e.id === id) ?? null;
  }, [selectedMesh, selectedRegistryId]);

  const activePathway = useMemo(
    () =>
      activeCircuit === 'pulmonary'
        ? PULMONARY_PATHWAY
        : activeCircuit === 'systemic'
          ? SYSTEMIC_PATHWAY
          : [...PULMONARY_PATHWAY, ...SYSTEMIC_PATHWAY],
    [activeCircuit],
  );
  const currentWaypoint =
    module === 'cardio' && circulationStepIdx >= 0
      ? activePathway[circulationStepIdx % activePathway.length] ?? null
      : null;

  const modes = module === 'cardio' ? CARDIO_MODES : NEURO_MODES;
  const isClipMode =
    inspectionMode === 'coronal' || inspectionMode === 'sagittal' || inspectionMode === 'axial';

  const handlePickRegistry = (entry: AnatomyEntry) => {
    if (module === 'cardio') {
      if (
        (entry.category === 'Arterial System' || entry.category === 'Venous System') &&
        cardioScope !== 'vascular'
      ) {
        setCardioScope('vascular');
      }
    } else if (
      (entry.category === 'Cerebral Arterial Supply' || entry.category === 'Venous Sinuses') &&
      neuroScope !== 'cerebral-vascular'
    ) {
      setNeuroScope('cerebral-vascular');
    }
    selectMesh(null);
    selectRegistry(entry.id);
    if (window.innerWidth < 1024) setMobileDrawer('right');
  };

  const handlePickRawMesh = (m: LoadedMeshInfo) => {
    selectMesh(m);
    if (window.innerWidth < 1024) setMobileDrawer('right');
  };

  const renderLeftPanel = () => (
    <div className="flex h-full flex-col">
      <div className="space-y-3 border-b border-white/10 p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono-sci text-[10px] tracking-[0.16em] text-[#67e8f9] uppercase">
            <Layers className="h-3.5 w-3.5" />
            {module === 'cardio' ? 'Cardio Hierarchy' : 'Neuro Hierarchy'}
          </div>
          <button
            type="button"
            onClick={() => {
              setLeftOpen(false);
              setMobileDrawer('none');
            }}
            className="rounded-lg p-1 text-[#8a9fb3] hover:bg-white/5 hover:text-white"
            title="Collapse hierarchy"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scope switcher */}
        {module === 'cardio' ? (
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#040910] p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setCardioScope('heart')}
              className={`rounded-lg px-2 py-1.5 font-medium transition ${
                cardioScope === 'heart'
                  ? 'bg-[#e04856]/25 text-[#ff9aa4]'
                  : 'text-[#8a9fb3] hover:text-white'
              }`}
            >
              Heart Focus
            </button>
            <button
              type="button"
              onClick={() => setCardioScope('vascular')}
              className={`rounded-lg px-2 py-1.5 font-medium transition ${
                cardioScope === 'vascular'
                  ? 'bg-[#e04856]/25 text-[#ff9aa4]'
                  : 'text-[#8a9fb3] hover:text-white'
              }`}
            >
              Full Vascular
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#040910] p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setNeuroScope('brain')}
              className={`rounded-lg px-2 py-1.5 font-medium transition ${
                neuroScope === 'brain'
                  ? 'bg-[#38bdf8]/20 text-[#7dd3fc]'
                  : 'text-[#8a9fb3] hover:text-white'
              }`}
            >
              Brain Anatomy
            </button>
            <button
              type="button"
              onClick={() => setNeuroScope('cerebral-vascular')}
              className={`rounded-lg px-2 py-1.5 font-medium transition ${
                neuroScope === 'cerebral-vascular'
                  ? 'bg-[#38bdf8]/20 text-[#7dd3fc]'
                  : 'text-[#8a9fb3] hover:text-white'
              }`}
            >
              Circle of Willis
            </button>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#7a90a6]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search structure or vessel…"
            className="w-full rounded-xl border border-white/10 bg-[#040910] py-1.5 pr-3 pl-8 text-xs text-[#e8f0f6] placeholder:text-[#667a8e] focus:border-[#38bdf8]/50 focus:outline-none"
          />
        </div>
      </div>

      <div className="v-scroll flex-1 space-y-2 overflow-y-auto p-3">
        {groupedHierarchy.map(([category, entries]) => {
          const isCollapsed = Boolean(collapsedCats[category]);
          return (
            <div key={category} className="rounded-xl border border-white/[0.06] bg-[#060d16]/70">
              <button
                type="button"
                onClick={() =>
                  setCollapsedCats((prev) => ({ ...prev, [category]: !prev[category] }))
                }
                className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold text-[#c5d6e6] hover:text-white"
              >
                <span>{category}</span>
                {isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5 text-[#7a90a6]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-[#7a90a6]" />
                )}
              </button>
              {!isCollapsed && (
                <div className="space-y-0.5 px-1.5 pb-2">
                  {entries.map((entry) => {
                    const active =
                      selectedRegistryId === entry.id || selectedMesh?.registryId === entry.id;
                    const count = meshCountByReg.get(entry.id) ?? 0;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handlePickRegistry(entry)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                          active
                            ? 'border border-[#38bdf8]/40 bg-[#38bdf8]/15 text-white'
                            : 'text-[#96abc0] hover:bg-white/[0.05] hover:text-[#e8f0f6]'
                        }`}
                      >
                        <span className="truncate">{entry.scientificName}</span>
                        {entry.inSourceMesh ? (
                          <span className="shrink-0 font-mono-sci text-[9px] text-[#67e8f9]">
                            {count > 0 ? count : 'GLB'}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded bg-amber-500/15 px-1 font-mono-sci text-[8px] text-amber-300">
                            REF
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {matchedRawMeshes.length > 0 && (
          <div className="space-y-1 border-t border-white/10 pt-2">
            <div className="px-1 font-mono-sci text-[9px] tracking-wider text-[#7a90a6] uppercase">
              Direct GLB Meshes
            </div>
            {matchedRawMeshes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handlePickRawMesh(m)}
                className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-[10px] transition ${
                  selectedMesh?.id === m.id
                    ? 'bg-[#38bdf8]/20 text-white'
                    : 'text-[#8aa0b5] hover:bg-white/5 hover:text-white'
                }`}
              >
                {m.displayName}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderRightPanel = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 p-3.5">
        <div className="flex items-center gap-2 font-mono-sci text-[10px] tracking-[0.16em] text-[#67e8f9] uppercase">
          <Info className="h-3.5 w-3.5" />
          Universal Inspector
        </div>
        <button
          type="button"
          onClick={() => {
            setRightOpen(false);
            setMobileDrawer('none');
          }}
          className="rounded-lg p-1 text-[#8a9fb3] hover:bg-white/5 hover:text-white"
          title="Collapse inspector"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="v-scroll flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {activeRegistry || selectedMesh ? (
          <>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <OxyBadge
                  oxygenation={
                    activeRegistry?.oxygenation ?? selectedMesh?.oxygenation ?? 'neutral'
                  }
                />
                {activeRegistry ? (
                  activeRegistry.inSourceMesh ? (
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono-sci text-[10px] text-emerald-300">
                      Verified GLB
                    </span>
                  ) : (
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono-sci text-[10px] text-amber-300">
                      Reference Only
                    </span>
                  )
                ) : (
                  <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono-sci text-[10px] text-sky-300">
                    Segmented Mesh
                  </span>
                )}
              </div>

              <h2 className="font-display text-base font-semibold text-[#e8f0f6]">
                {selectedMesh?.displayName ?? activeRegistry?.scientificName}
              </h2>
              {selectedMesh && activeRegistry && (
                <p className="text-[11px] text-[#7dd3fc]">Group: {activeRegistry.scientificName}</p>
              )}
              {activeRegistry?.altNames && (
                <p className="text-[11px] italic text-[#8a9fb3]">{activeRegistry.altNames}</p>
              )}
            </div>

            {(selectedMesh || (activeRegistry && activeRegistry.inSourceMesh)) && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={toggleIsolate}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-medium transition ${
                    isolateSelected
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/20 text-white'
                      : 'border-white/10 bg-[#08121e] text-[#c5d6e6] hover:border-[#38bdf8]/40'
                  }`}
                >
                  {isolateSelected ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {isolateSelected ? 'Show All' : 'Isolate'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetView();
                    flyTo([0.25, 0.14, 1], [0, 0, 0]);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#08121e] px-3 py-2 text-[11px] font-medium text-[#c5d6e6] transition hover:border-white/25 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            )}

            {activeRegistry ? (
              <div className="space-y-3">
                <p className="leading-relaxed text-[#a8bcd0]">{activeRegistry.description}</p>

                <div className="v-card space-y-2.5 rounded-xl p-3">
                  <div>
                    <div className="font-mono-sci text-[9px] tracking-wider text-[#67e8f9] uppercase">
                      Location
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#c7d8e8]">{activeRegistry.location}</p>
                  </div>
                  <div>
                    <div className="font-mono-sci text-[9px] tracking-wider text-[#67e8f9] uppercase">
                      {module === 'cardio' ? 'Origin / Inflow' : 'Primary Input'}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#c7d8e8]">
                      {activeRegistry.originOrInflow}
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-sci text-[9px] tracking-wider text-[#67e8f9] uppercase">
                      {module === 'cardio' ? 'Drainage / Outflow' : 'Projection / Drainage'}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#c7d8e8]">
                      {activeRegistry.drainageOrOutflow}
                    </p>
                  </div>
                </div>

                {activeRegistry.connected.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="font-mono-sci text-[9px] tracking-wider text-[#8a9fb3] uppercase">
                      Connected Structures
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeRegistry.connected.map((c) => (
                        <span
                          key={c}
                          className="rounded-lg border border-white/10 bg-[#08121e] px-2 py-0.5 text-[10px] text-[#c2d4e6]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-white/10 pt-2.5 font-mono-sci text-[10px] text-[#7a90a6]">
                  <div>Status: {activeRegistry.verificationStatus}</div>
                  <div className="mt-0.5">Ref: {activeRegistry.reference}</div>
                  {activeRegistry.sourceGlb && (
                    <div className="mt-0.5">Source: {activeRegistry.sourceGlb}</div>
                  )}
                </div>
              </div>
            ) : (
              selectedMesh && (
                <div className="v-card space-y-2 rounded-xl p-3 text-[11px] text-[#9eb2c6]">
                  <div>
                    <span className="text-[#67e8f9]">GLB Node:</span> {selectedMesh.name}
                  </div>
                  <div>
                    <span className="text-[#67e8f9]">Source Asset:</span> {selectedMesh.sourceGlb}
                  </div>
                  <div>
                    <span className="text-[#67e8f9]">Classification:</span> {selectedMesh.subGroup}
                  </div>
                  <p className="pt-1 text-[10px] text-[#7a90a6]">
                    Individual segmented Z-Anatomy mesh. Choose a linked anatomical group from the
                    left hierarchy for textbook outflow and reference notes.
                  </p>
                </div>
              )
            )}
          </>
        ) : (
          <div className="space-y-4">
            <div className="v-card space-y-2 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-[#67e8f9]">
                <Sparkles className="h-4 w-4" />
                <span className="font-display text-sm font-semibold">
                  {module === 'cardio' ? 'VITALIS CARDIO Guide' : 'VITALIS NEURO Guide'}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-[#92a6ba]">
                Click any 3D structure directly in the viewport or pick an anatomical group on the
                left to inspect location, inflow/outflow, oxygenation, and open-source verification
                status.
              </p>
            </div>

            {module === 'cardio' ? (
              <div className="v-card space-y-2 rounded-2xl p-4 text-[11px]">
                <div className="font-mono-sci text-[9px] tracking-wider text-[#8a9fb3] uppercase">
                  Hemodynamic Color Legend
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e04856]" />
                  Oxygen-rich blood (Systemic arteries, Pulmonary veins, LA/LV)
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />
                  Oxygen-poor blood (Pulmonary trunk/arteries, SVC/IVC, RA/RV)
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e2e8f0]" />
                  Cardiac valves (Tricuspid, Mitral, Pulmonary, Aortic)
                </div>
                <p className="pt-1 text-[10px] text-[#7a90a6]">
                  Capillary beds in the flow simulation are conceptual loops anchored between real
                  arterial and venous GLB trunks.
                </p>
              </div>
            ) : (
              <div className="v-card space-y-2 rounded-2xl p-4 text-[11px]">
                <div className="font-mono-sci text-[9px] tracking-wider text-[#8a9fb3] uppercase">
                  Neurovascular Legend
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#b8c4d0]" />
                  Cerebral cortex (Frontal, Parietal, Temporal, Occipital)
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#a78bfa]" />
                  Deep nuclei (Thalamus, Hypothalamus, Basal ganglia, Limbic)
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
                  Ventricular CSF system &amp; Aqueduct
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e04856]" />
                  Circle of Willis (Internal carotid, Basilar, ACA/MCA/PCA)
                </div>
                <div className="flex items-center gap-2 text-[#d4e2f0]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />
                  Dural venous sinuses
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative flex h-full w-full overflow-hidden">
      {/* Desktop Left Sidebar */}
      {leftOpen && (
        <aside className="v-glass z-20 hidden w-72 shrink-0 border-y-0 border-l-0 lg:block">
          {renderLeftPanel()}
        </aside>
      )}

      {/* Main Center 3D Viewport Area */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Top Camera & Status Strip */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-nowrap items-center justify-between gap-2 sm:flex-wrap">
          <div className="pointer-events-auto flex min-w-0 items-center gap-1.5">
            {!leftOpen && (
              <button
                type="button"
                onClick={() => setLeftOpen(true)}
                className="v-glass hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] text-[#c5d6e6] hover:text-white lg:inline-flex"
              >
                <PanelLeft className="h-3.5 w-3.5 text-[#38bdf8]" />
                Hierarchy
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileDrawer('left')}
              className="v-glass inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] text-[#c5d6e6] lg:hidden"
            >
              <PanelLeft className="h-3.5 w-3.5 text-[#38bdf8]" />
              Parts
            </button>
            <div className="v-glass inline-flex min-w-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-mono-sci text-[10px] text-[#b4c8dc]">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  ready ? 'bg-emerald-400' : 'animate-pulse bg-[#38bdf8]'
                }`}
              />
              <span className="max-w-[140px] truncate sm:max-w-none">{statusMsg}</span>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1">
            <div className="v-glass hidden items-center gap-0.5 rounded-xl p-1 sm:flex">
              <Compass className="mx-1.5 h-3.5 w-3.5 text-[#38bdf8]" />
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => flyTo(p.pos, [0, 0, 0])}
                  className="rounded-lg px-2 py-1 text-[10px] font-medium text-[#9eb2c6] transition hover:bg-white/10 hover:text-white"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  resetView();
                  flyTo([0.25, 0.14, 1], [0, 0, 0]);
                }}
                className="ml-0.5 rounded-lg px-2 py-1 text-[10px] font-medium text-[#67e8f9] transition hover:bg-[#38bdf8]/20"
                title="Reset camera & filters"
              >
                Reset
              </button>
            </div>

            {!rightOpen && (
              <button
                type="button"
                onClick={() => setRightOpen(true)}
                className="v-glass hidden items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] text-[#c5d6e6] hover:text-white lg:inline-flex"
              >
                <PanelRight className="h-3.5 w-3.5 text-[#38bdf8]" />
                Inspector
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileDrawer('right')}
              className="v-glass inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] text-[#c5d6e6] lg:hidden"
            >
              <PanelRight className="h-3.5 w-3.5 text-[#38bdf8]" />
              Info
            </button>
          </div>
        </div>

        {/* 3D Canvas */}
        <div className="min-h-0 flex-1">
          <VitalisViewport3D
            module={module}
            onCatalogReady={setCatalog}
            onStatus={(msg, isReady) => {
              setStatusMsg(msg);
              setReady(isReady);
            }}
          />
        </div>

        {/* Bottom Context-Aware Simulation & Cutaway Controls */}
        <div className="v-glass z-20 flex flex-col gap-2 border-x-0 border-b-0 px-3 py-2.5 sm:px-4">
          {/* Active Step-by-Step Banner */}
          {currentWaypoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#38bdf8]/30 bg-[#081624]/90 px-3 py-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-sci text-[10px] text-[#67e8f9]">
                  STEP {(circulationStepIdx % activePathway.length) + 1}/{activePathway.length}
                </span>
                <span className="font-semibold text-white">{currentWaypoint.label}</span>
                <OxyBadge oxygenation={currentWaypoint.oxygenation} />
                {currentWaypoint.isConceptualCapillary && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-sci text-[9px] text-amber-300">
                    Conceptual Loop
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[#9eb2c6]">{currentWaypoint.note}</span>
            </div>
          )}

          <div className="v-scroll flex items-center gap-2 overflow-x-auto pb-0.5">
            {/* Inspection / Section Modes */}
            <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-white/10 bg-[#040910]/90 p-0.5">
              {modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setInspectionMode(m.id)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-medium whitespace-nowrap transition ${
                    inspectionMode === m.id
                      ? 'bg-[#38bdf8]/25 text-[#7dd3fc]'
                      : 'text-[#8a9fb3] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {isClipMode && (
              <div className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-[#040910]/90 px-2.5 py-1 text-[10px]">
                <span className="font-mono-sci text-[#67e8f9] uppercase">{inspectionMode}</span>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.02}
                  value={sectionOffset}
                  onChange={(e) => setSectionOffset(Number(e.target.value))}
                  className="v-range w-20"
                />
              </div>
            )}

            {/* Cardio Blood Circulation Controls */}
            {module === 'cardio' && (
              <div className="ml-auto flex shrink-0 items-center gap-1 rounded-xl border border-[#e04856]/25 bg-[#0a0810]/90 px-1.5 py-0.5">
                <Activity className="h-3.5 w-3.5 text-[#f06e7a]" />
                <button
                  type="button"
                  onClick={() => setCirculationPlaying(!circulationPlaying)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold whitespace-nowrap transition ${
                    circulationPlaying
                      ? 'bg-[#e04856]/30 text-white'
                      : 'bg-[#e04856]/15 text-[#ff9aa4] hover:bg-[#e04856]/25'
                  }`}
                >
                  {circulationPlaying ? (
                    <>
                      <Pause className="h-3 w-3" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" /> Play Flow
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setCirculationSpeed(circulationSpeed < 0.8 ? 1 : 0.35)}
                  className="rounded-lg border border-white/10 px-1.5 py-1 font-mono-sci text-[10px] text-[#c5d6e6] hover:text-white"
                  title="Toggle flow speed"
                >
                  {circulationSpeed < 0.8 ? '0.35×' : '1×'}
                </button>

                <select
                  aria-label="Active circulation circuit"
                  value={activeCircuit}
                  onChange={(e) => {
                    setActiveCircuit(e.target.value as 'both' | 'pulmonary' | 'systemic');
                    setCirculationStepIdx(-1);
                  }}
                  className="rounded-lg border border-white/10 bg-[#050b14] px-1.5 py-1 text-[10px] text-[#d6e4f2] focus:outline-none"
                >
                  <option value="both">Both</option>
                  <option value="pulmonary">Pulmonary</option>
                  <option value="systemic">Systemic</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setCirculationStepIdx(
                      circulationStepIdx <= 0 ? activePathway.length - 1 : circulationStepIdx - 1,
                    )
                  }
                  className="rounded-lg border border-white/10 p-1 text-[#c5d6e6] hover:text-white"
                  title="Previous circulation step"
                >
                  <ChevronLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCirculationStepIdx(
                      circulationStepIdx < 0 ? 0 : (circulationStepIdx + 1) % activePathway.length,
                    )
                  }
                  className="rounded-lg border border-white/10 p-1 text-[#c5d6e6] hover:text-white"
                  title="Next circulation step"
                >
                  <ChevronRight className="h-3 w-3" />
                </button>

                {(circulationPlaying || circulationStepIdx >= 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCirculationPlaying(false);
                      setCirculationStepIdx(-1);
                    }}
                    className="rounded-lg p-1 text-[#8a9fb3] hover:text-white"
                    title="Stop & reset circulation"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Right Inspector */}
      {rightOpen && (
        <aside className="v-glass z-20 hidden w-80 shrink-0 border-y-0 border-r-0 lg:block">
          {renderRightPanel()}
        </aside>
      )}

      {/* Mobile Slide-Over Drawers */}
      {mobileDrawer !== 'none' && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="flex-1 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileDrawer('none')}
          />
          <div className="v-glass h-full w-[84vw] max-w-xs">
            {mobileDrawer === 'left' ? renderLeftPanel() : renderRightPanel()}
          </div>
        </div>
      )}
    </div>
  );
}
