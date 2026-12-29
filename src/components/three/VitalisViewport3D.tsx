import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PULMONARY_PATHWAY, SYSTEMIC_PATHWAY } from '../../data/anatomyRegistry';
import {
  classifyCardioMesh,
  classifyNeuroMesh,
  colorForMesh,
  formatMeshName,
  matchRegistryId,
  normalizeRawName,
} from '../../data/meshClassifier';
import { useVitalisStore } from '../../store/useVitalisStore';
import type { CirculationWaypoint, LoadedMeshInfo, VitalisModule } from '../../types/vitalis';

interface MeshRecord {
  info: LoadedMeshInfo;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  isHeartLocal: boolean;
  isBrainCore: boolean;
  isCerebralVessel: boolean;
}

interface VitalisViewportProps {
  module: VitalisModule;
  onCatalogReady: (items: LoadedMeshInfo[]) => void;
  onStatus: (msg: string, ready: boolean) => void;
}

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class ViewportErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center p-8 text-center">
          <div className="v-card max-w-sm rounded-2xl p-5 text-xs text-[#8a9fb3]">
            WebGL viewport encountered an error. You can still browse all anatomical structures in
            the hierarchy and Anatomy Library.
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CirculationParticles({
  curve,
  color,
  playing,
  speed,
  visible,
  radius,
}: {
  curve: THREE.CatmullRomCurve3 | null;
  color: string;
  playing: boolean;
  speed: number;
  visible: boolean;
  radius: number;
}) {
  const count = 20;
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const phaseRef = useRef(0);

  const linePts = useMemo(() => {
    if (!curve) return [];
    return curve.getPoints(72).map((p) => [p.x, p.y, p.z] as [number, number, number]);
  }, [curve]);

  useFrame((_, dt) => {
    if (!curve || !visible) return;
    if (playing) {
      phaseRef.current = (phaseRef.current + dt * 0.22 * speed) % 1;
    }
    for (let i = 0; i < count; i++) {
      const m = refs.current[i];
      if (!m) continue;
      const t = (phaseRef.current + i / count) % 1;
      curve.getPointAt(t, m.position);
    }
  });

  if (!curve || !visible) return null;

  return (
    <group>
      <Line points={linePts} color={color} lineWidth={1.6} transparent opacity={0.55} />
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el; }}>
          <sphereGeometry args={[radius, 12, 12]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

function VitalisScene({ module, onCatalogReady, onStatus }: VitalisViewportProps) {
  const { camera, gl, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const rootRef = useRef<THREE.Group | null>(null);
  const recordsRef = useRef<MeshRecord[]>([]);
  const byIdRef = useRef<Map<string, MeshRecord>>(new Map());
  const clipPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 0, -1), 0));
  const goalPosRef = useRef<THREE.Vector3 | null>(null);
  const goalTargetRef = useRef<THREE.Vector3 | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const valvePhaseRef = useRef(0);

  const [loadTick, setLoadTick] = useState(0);
  const [heroBox, setHeroBox] = useState<{ center: THREE.Vector3; radius: number } | null>(null);

  const cardioScope = useVitalisStore((s) => s.cardioScope);
  const neuroScope = useVitalisStore((s) => s.neuroScope);
  const inspectionMode = useVitalisStore((s) => s.inspectionMode);
  const sectionOffset = useVitalisStore((s) => s.sectionOffset);
  const selectedMesh = useVitalisStore((s) => s.selectedMesh);
  const selectedRegistryId = useVitalisStore((s) => s.selectedRegistryId);
  const selectMesh = useVitalisStore((s) => s.selectMesh);
  const isolateSelected = useVitalisStore((s) => s.isolateSelected);
  const circulationPlaying = useVitalisStore((s) => s.circulationPlaying);
  const circulationSpeed = useVitalisStore((s) => s.circulationSpeed);
  const circulationStepIdx = useVitalisStore((s) => s.circulationStepIdx);
  const activeCircuit = useVitalisStore((s) => s.activeCircuit);
  const cameraPreset = useVitalisStore((s) => s.cameraPreset);
  const lastRegFocusRef = useRef<string | null>(null);

  useEffect(() => {
    gl.localClippingEnabled = true;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.18;
  }, [gl]);

  // Load real Z-Anatomy GLB assets cleanly via local Draco decoder
  useEffect(() => {
    let active = true;
    const draco = new DRACOLoader();
    draco.setDecoderPath('./draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    recordsRef.current = [];
    byIdRef.current.clear();
    if (rootRef.current) {
      while (rootRef.current.children.length > 0) {
        rootRef.current.remove(rootRef.current.children[0]);
      }
    }

    const files: Array<'cardiovascular.glb' | 'nervous.glb' | 'visceral.glb'> =
      module === 'cardio'
        ? ['cardiovascular.glb']
        : ['nervous.glb', 'cardiovascular.glb', 'visceral.glb'];

    onStatus(
      module === 'cardio'
        ? 'Loading real cardiovascular anatomy…'
        : 'Loading brain, deep nuclei & Circle of Willis…',
      false,
    );

    const loadFile = (file: 'cardiovascular.glb' | 'nervous.glb' | 'visceral.glb') =>
      new Promise<void>((resolve) => {
        loader.load(
          `./models/${file}`,
          (gltf) => {
            if (!active || !rootRef.current) return resolve();
            rootRef.current.add(gltf.scene);
            gltf.scene.updateMatrixWorld(true);

            let localIdx = 0;
            const parserAssoc = gltf.parser?.associations;
            const gltfNodes = (gltf.parser?.json as { nodes?: Array<{ name?: string }> } | undefined)?.nodes;
            gltf.scene.traverse((obj) => {
              if (!(obj instanceof THREE.Mesh)) return;
              const assoc = parserAssoc?.get(obj) as { nodes?: number } | undefined;
              const parentAssoc = obj.parent ? (parserAssoc?.get(obj.parent) as { nodes?: number } | undefined) : undefined;
              const origName =
                (assoc?.nodes !== undefined ? gltfNodes?.[assoc.nodes]?.name : undefined) ||
                (parentAssoc?.nodes !== undefined ? gltfNodes?.[parentAssoc.nodes]?.name : undefined);
              let rawName = origName || obj.name || '';
              if (!rawName || rawName.startsWith('Mesh') || rawName.startsWith('Object_')) {
                rawName = obj.parent?.name || rawName;
              }
              rawName = normalizeRawName(rawName);
              const lower = rawName.toLowerCase();

              // Filter unneeded body parts in NEURO so only brain + Circle of Willis + pituitary/pineal load
              if (module === 'neuro') {
                if (file === 'visceral.glb') {
                  if (!lower.includes('adenohypophysis') && !lower.includes('neurohypophysis') && !lower.includes('pineal gland')) {
                    obj.visible = false;
                    return;
                  }
                } else if (file === 'cardiovascular.glb') {
                  const cv = classifyCardioMesh(rawName);
                  if (!cv.isCerebralVessel) {
                    obj.visible = false;
                    return;
                  }
                } else if (file === 'nervous.glb') {
                  const nv = classifyNeuroMesh(rawName);
                  if (!nv.isBrainCore) {
                    obj.visible = false;
                    return;
                  }
                }
              }

              const cvInfo = file === 'cardiovascular.glb' ? classifyCardioMesh(rawName) : null;
              const nvInfo = file === 'nervous.glb' ? classifyNeuroMesh(rawName) : null;
              const subGroup: LoadedMeshInfo['subGroup'] = cvInfo
                ? cvInfo.subGroup
                : nvInfo
                  ? nvInfo.subGroup
                  : 'brain-gland';
              const oxygenation = cvInfo ? cvInfo.oxygenation : 'neutral';
              const baseHex = colorForMesh(subGroup, oxygenation);
              const baseColor = new THREE.Color(baseHex);

              const mat = new THREE.MeshStandardMaterial({
                color: baseColor,
                roughness: subGroup === 'heart-valve' ? 0.32 : subGroup.startsWith('brain') ? 0.48 : 0.36,
                metalness: 0.08,
                side: THREE.FrontSide,
                transparent: false,
                opacity: 1,
                clippingPlanes: [],
              });
              obj.material = mat;

              const id = `${file}:${localIdx++}:${rawName}`;
              obj.userData.vitalisId = id;

              const box = new THREE.Box3().setFromObject(obj);
              const center = box.getCenter(new THREE.Vector3());
              const size = box.getSize(new THREE.Vector3());

              const info: LoadedMeshInfo = {
                id,
                name: rawName,
                displayName: formatMeshName(rawName),
                sourceGlb: file,
                module,
                subGroup,
                oxygenation,
                registryId: matchRegistryId(module, rawName),
                center: [center.x, center.y, center.z],
                size: [size.x, size.y, size.z],
              };

              const rec: MeshRecord = {
                info,
                mesh: obj,
                mat,
                baseColor,
                isHeartLocal: cvInfo?.isHeartLocal ?? false,
                isBrainCore: nvInfo?.isBrainCore ?? file === 'visceral.glb',
                isCerebralVessel: cvInfo?.isCerebralVessel ?? false,
              };
              recordsRef.current.push(rec);
              byIdRef.current.set(id, rec);
            });
            resolve();
          },
          undefined,
          () => resolve(),
        );
      });

    void Promise.all(files.map(loadFile)).then(() => {
      if (!active) return;
      onCatalogReady(recordsRef.current.map((r) => r.info));
      setLoadTick((t) => t + 1);
      onStatus(`${recordsRef.current.length} real anatomical meshes ready`, true);
      invalidate();
    });

    return () => {
      active = false;
      draco.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [module]);

  // Compute exact hero bounding box for Heart, Full Vascular, Brain, or Circle of Willis
  useEffect(() => {
    if (recordsRef.current.length === 0) return;
    const box = new THREE.Box3();
    for (const r of recordsRef.current) {
    if (module === 'cardio') {
      if (cardioScope === 'heart' && !r.isHeartLocal) continue;
    } else {
      if (inspectionMode === 'nuclei' && r.info.subGroup !== 'brain-internal' && r.info.subGroup !== 'brain-gland') continue;
      if (inspectionMode === 'ventricles' && r.info.subGroup !== 'brain-ventricle') continue;
      if ((neuroScope === 'cerebral-vascular' || inspectionMode === 'willis') && !r.isCerebralVessel) continue;
    }
      box.expandByObject(r.mesh);
    }
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) * 0.5;
    setHeroBox({ center, radius });

    const mult =
      module === 'cardio'
        ? cardioScope === 'heart'
          ? 2.15
          : 3.35
        : neuroScope === 'cerebral-vascular' || inspectionMode === 'willis'
          ? 3.1
          : inspectionMode === 'nuclei' || inspectionMode === 'ventricles'
            ? 2.6
            : 2.8;
    const dist = radius * mult;
    const tgt = center.clone();
    const pos = center.clone().add(new THREE.Vector3(dist * 0.22, dist * 0.12, dist));
    if (controlsRef.current) {
      camera.position.copy(pos);
      controlsRef.current.target.copy(tgt);
      controlsRef.current.update();
      goalPosRef.current = null;
      goalTargetRef.current = null;
    } else {
      goalTargetRef.current = tgt;
      goalPosRef.current = pos;
    }
    invalidate();
  }, [loadTick, module, cardioScope, neuroScope, inspectionMode, camera, invalidate]);

  // Sync cutaway clipping planes, visibility, transparency, X-ray & selection
  useEffect(() => {
    const plane = clipPlaneRef.current;
    const isClip = inspectionMode === 'coronal' || inspectionMode === 'sagittal' || inspectionMode === 'axial';
    const c = heroBox?.center ?? new THREE.Vector3();
    const r = heroBox?.radius ?? 0.2;

    if (inspectionMode === 'coronal') {
      plane.set(new THREE.Vector3(0, 0, -1), c.z + sectionOffset * r * 1.1);
    } else if (inspectionMode === 'sagittal') {
      plane.set(new THREE.Vector3(-1, 0, 0), c.x + sectionOffset * r * 1.1);
    } else if (inspectionMode === 'axial') {
      plane.set(new THREE.Vector3(0, -1, 0), c.y + sectionOffset * r * 1.1);
    }

    const activePlanes = isClip ? [plane] : [];
    const selId = selectedMesh?.id ?? null;
    const activeReg = !selId ? selectedRegistryId : null;

    // Resolve step-by-step circulation waypoint match
    const stepList =
      module === 'cardio' && circulationStepIdx >= 0
        ? activeCircuit === 'pulmonary'
          ? PULMONARY_PATHWAY
          : activeCircuit === 'systemic'
            ? SYSTEMIC_PATHWAY
            : [...PULMONARY_PATHWAY, ...SYSTEMIC_PATHWAY]
        : null;
    const activeWp = stepList ? stepList[circulationStepIdx % stepList.length] ?? null : null;
    const wpMatcher = activeWp?.meshMatcher?.toLowerCase() ?? null;

    const regFocusBox = new THREE.Box3();

    for (const rec of recordsRef.current) {
      const { subGroup } = rec.info;
      const isWpMatch = wpMatcher !== null && rec.info.name.toLowerCase().includes(wpMatcher);
      const isSelected =
        rec.info.id === selId ||
        (activeReg !== null && rec.info.registryId === activeReg) ||
        isWpMatch;
      let visible = true;

      if (isolateSelected && (selId || activeReg)) {
        visible = isSelected;
      } else if (module === 'cardio') {
        if (cardioScope === 'heart' && !rec.isHeartLocal && !isSelected) visible = false;
        if (inspectionMode === 'valves') visible = subGroup === 'heart-valve' || subGroup === 'heart-papillary';
        if (inspectionMode === 'chambers') visible = subGroup === 'heart-chamber' || subGroup === 'heart-valve';
      } else {
        if (neuroScope === 'cerebral-vascular' && !rec.isCerebralVessel) visible = false;
        if (inspectionMode === 'nuclei') visible = subGroup === 'brain-internal' || subGroup === 'brain-gland';
        if (inspectionMode === 'ventricles') visible = subGroup === 'brain-ventricle';
        if (inspectionMode === 'willis') visible = rec.isCerebralVessel;
      }
      rec.mesh.visible = visible;
      if (isSelected && visible) {
        regFocusBox.expandByObject(rec.mesh);
      }

      const mat = rec.mat;
      const prevTrans = mat.transparent;
      const prevClip = (mat.clippingPlanes?.length ?? 0) > 0;
      const prevSide = mat.side;

      const hasSelection = selId !== null || activeReg !== null || activeWp !== null;
      const dimForSelection = hasSelection && !isSelected && !isolateSelected;
      const isTransparentMode = inspectionMode === 'transparent' || dimForSelection;

      const outerShellGhost =
        inspectionMode === 'transparent' && (subGroup === 'brain-lobe' || subGroup === 'heart-chamber');

      const opacity = isSelected
        ? 1
        : outerShellGhost
          ? 0.22
          : inspectionMode === 'transparent'
            ? 0.35
            : dimForSelection
              ? 0.22
              : 1;

      mat.clippingPlanes = activePlanes;
      mat.side = isClip || isSelected ? THREE.DoubleSide : THREE.FrontSide;
      mat.transparent = isTransparentMode || opacity < 0.99;
      mat.depthWrite = opacity >= 0.65 || isSelected;
      mat.opacity = opacity;
      mat.color.copy(isSelected ? rec.baseColor.clone().lerp(new THREE.Color('#38bdf8'), 0.45) : rec.baseColor);
      mat.emissive.set(isSelected ? '#38bdf8' : subGroup === 'brain-ventricle' ? '#0ea5e9' : '#000000');
      mat.emissiveIntensity = isSelected ? 0.55 : subGroup === 'brain-ventricle' ? 0.22 : 0;

      if (prevTrans !== mat.transparent || prevClip !== isClip || prevSide !== mat.side) {
        mat.needsUpdate = true;
      }
    }

    // Smooth camera focus when user picks a registry group from the left hierarchy sidebar
    const focusKey = activeReg ? `reg:${activeReg}` : activeWp ? `wp:${activeWp.id}` : null;
    if (focusKey && focusKey !== lastRegFocusRef.current && !regFocusBox.isEmpty()) {
      lastRegFocusRef.current = focusKey;
      const tgt = regFocusBox.getCenter(new THREE.Vector3());
      const sz = regFocusBox.getSize(new THREE.Vector3());
      const rad = Math.max(sz.x, sz.y, sz.z) * 0.5;
      const dir = camera.position
        .clone()
        .sub(controlsRef.current?.target ?? tgt)
        .normalize();
      if (dir.lengthSq() < 0.001) dir.set(0.25, 0.14, 1).normalize();
      goalTargetRef.current = tgt;
      goalPosRef.current = tgt.clone().add(dir.multiplyScalar(Math.max(0.2, rad * 3.4)));
    } else if (!focusKey) {
      lastRegFocusRef.current = null;
    }

    invalidate();
  }, [
    loadTick,
    module,
    cardioScope,
    neuroScope,
    inspectionMode,
    sectionOffset,
    selectedMesh,
    selectedRegistryId,
    isolateSelected,
    circulationStepIdx,
    activeCircuit,
    heroBox,
    camera,
    invalidate,
  ]);

  // Reset valve scale when live circulation pauses
  useEffect(() => {
    if (module !== 'cardio' || circulationPlaying) return;
    for (const rec of recordsRef.current) {
      if (rec.info.subGroup === 'heart-valve') {
        rec.mesh.scale.setScalar(1);
      }
    }
    invalidate();
  }, [module, circulationPlaying, invalidate]);

  // Camera presets from toolbar (Front, Back, Left, Right, Superior, Inferior, Reset)
  useEffect(() => {
    if (!cameraPreset || !heroBox) return;
    const { pos, target } = cameraPreset;
    // Scale unit preset direction around real hero bounding box
    const dir = new THREE.Vector3(...pos).normalize();
    const dist = heroBox.radius * 3.15;
    goalTargetRef.current = target[0] === 0 && target[1] === 0 && target[2] === 0
      ? heroBox.center.clone()
      : new THREE.Vector3(...target);
    goalPosRef.current = goalTargetRef.current.clone().add(dir.multiplyScalar(dist));
    invalidate();
  }, [cameraPreset, heroBox, invalidate]);

  // Build real 3D circulation curves anchored to actual loaded GLB centers
  const { pulmCurve, sysCurve, stepBeaconPos } = useMemo(() => {
    if (module !== 'cardio' || loadTick === 0) {
      return { pulmCurve: null, sysCurve: null, stepBeaconPos: null as [number, number, number] | null };
    }
    const resolvePoint = (wp: CirculationWaypoint): THREE.Vector3 | null => {
      if (cardioScope === 'heart' && (wp.id === 's6' || wp.id === 's7' || wp.id === 's8')) {
        const heartRec = recordsRef.current.find((r) => r.info.name.toLowerCase() === 'left ventricle');
        const anchor = heartRec ? new THREE.Vector3(...heartRec.info.center) : heroBox?.center.clone() ?? new THREE.Vector3();
        if (wp.id === 's6') return anchor.clone().add(new THREE.Vector3(-0.012, -0.075, -0.015));
        if (wp.id === 's7') return anchor.clone().add(new THREE.Vector3(-0.055, -0.095, 0.005));
        if (wp.id === 's8') return anchor.clone().add(new THREE.Vector3(-0.058, -0.055, 0.018));
      }
      if (wp.meshMatcher) {
        const hit = recordsRef.current.find((r) =>
          r.info.name.toLowerCase().includes(wp.meshMatcher!),
        );
        if (hit) return new THREE.Vector3(...hit.info.center);
      }
      if (heroBox) {
        const heartRec = recordsRef.current.find((r) => r.info.name.toLowerCase() === 'left ventricle');
        const anchor = heartRec ? new THREE.Vector3(...heartRec.info.center) : heroBox.center.clone();
        if (wp.id === 'p7') {
          // Conceptual lung capillary bed just lateral to the heart toward left lung hilum
          return anchor.clone().add(new THREE.Vector3(0.085, 0.045, -0.01));
        }
        if (wp.id === 's7') {
          // Conceptual systemic capillary bed below the abdominal aorta
          const aortaHit = recordsRef.current.find((r) => r.info.name.toLowerCase().includes('abdominal aorta'));
          const base = aortaHit ? new THREE.Vector3(...aortaHit.info.center) : anchor;
          return base.clone().add(new THREE.Vector3(-0.045, -0.035, 0.01));
        }
        return anchor
          .clone()
          .add(new THREE.Vector3(wp.fallbackPos[0], wp.fallbackPos[1] - 0.25, wp.fallbackPos[2]).multiplyScalar(0.35));
      }
      return null;
    };
    const resolvePts = (list: CirculationWaypoint[]) => {
      const pts: THREE.Vector3[] = [];
      for (const wp of list) {
        const p = resolvePoint(wp);
        if (p) pts.push(p);
      }
      return pts.length >= 3 ? new THREE.CatmullRomCurve3(pts, false) : null;
    };

    let beacon: [number, number, number] | null = null;
    if (circulationStepIdx >= 0) {
      const list =
        activeCircuit === 'pulmonary'
          ? PULMONARY_PATHWAY
          : activeCircuit === 'systemic'
            ? SYSTEMIC_PATHWAY
            : [...PULMONARY_PATHWAY, ...SYSTEMIC_PATHWAY];
      const wp = list[circulationStepIdx % list.length];
      if (wp) {
        const p = resolvePoint(wp);
        if (p) beacon = [p.x, p.y, p.z];
      }
    }

    return {
      pulmCurve: resolvePts(PULMONARY_PATHWAY),
      sysCurve: resolvePts(SYSTEMIC_PATHWAY),
      stepBeaconPos: beacon,
    };
  }, [module, loadTick, cardioScope, heroBox, circulationStepIdx, activeCircuit]);

  // Smooth camera transition + subtle systolic/diastolic leaflet pulse during live circulation
  useFrame((_, dt) => {
    const controls = controlsRef.current;
    if (controls && goalPosRef.current && goalTargetRef.current) {
      camera.position.lerp(goalPosRef.current, 0.14);
      controls.target.lerp(goalTargetRef.current, 0.14);
      controls.update();
      if (
        camera.position.distanceTo(goalPosRef.current) < 0.004 &&
        controls.target.distanceTo(goalTargetRef.current) < 0.004
      ) {
        goalPosRef.current = null;
        goalTargetRef.current = null;
      } else {
        invalidate();
      }
    }

    if (module === 'cardio' && circulationPlaying) {
      valvePhaseRef.current += dt * Math.PI * 2 * 1.1 * circulationSpeed;
      const systole = Math.sin(valvePhaseRef.current) > 0;
      for (const rec of recordsRef.current) {
        if (rec.info.subGroup !== 'heart-valve') continue;
        const isAV = rec.info.name.toLowerCase().includes('atrioventricular');
        const pulse = (isAV ? (systole ? 0.92 : 1.06) : systole ? 1.06 : 0.92);
        rec.mesh.scale.setScalar(pulse);
      }
      invalidate();
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const id = e.object.userData?.vitalisId as string | undefined;
    if (!id) return;
    const rec = byIdRef.current.get(id);
    if (rec) {
      selectMesh(rec.info);
      const tgt = new THREE.Vector3(...rec.info.center);
      const rad = Math.max(...rec.info.size, heroBox?.radius ?? 0.12) * 0.65;
      const dir = camera.position.clone().sub(controlsRef.current?.target ?? new THREE.Vector3()).normalize();
      goalTargetRef.current = tgt;
      goalPosRef.current = tgt.clone().add(dir.multiplyScalar(Math.max(0.18, rad * 4.5)));
      invalidate();
    }
  };

  const applyHover = (id: string | null, hover: boolean) => {
    if (!id || id === selectedMesh?.id) return;
    const rec = byIdRef.current.get(id);
    if (!rec) return;
    rec.mat.emissive.set(hover ? '#38bdf8' : rec.info.subGroup === 'brain-ventricle' ? '#0ea5e9' : '#000000');
    rec.mat.emissiveIntensity = hover ? 0.35 : rec.info.subGroup === 'brain-ventricle' ? 0.22 : 0;
    invalidate();
  };

  const showPulm = module === 'cardio' && (circulationPlaying || circulationStepIdx >= 0) && (activeCircuit === 'both' || activeCircuit === 'pulmonary');
  const showSys = module === 'cardio' && (circulationPlaying || circulationStepIdx >= 0) && (activeCircuit === 'both' || activeCircuit === 'systemic');

  return (
    <>
      <hemisphereLight args={['#dcebf8', '#08121f', 0.95]} />
      <directionalLight position={[2.5, 3.2, 3.2]} intensity={2.0} color="#f8fafc" />
      <directionalLight position={[-3.0, 1.5, -2.5]} intensity={1.3} color="#38bdf8" />
      <directionalLight position={[0.5, -2.2, 2.0]} intensity={0.55} color="#e04856" />

      <group
        ref={rootRef}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          const id = e.object.userData?.vitalisId as string | undefined;
          if (!id || id === hoveredIdRef.current) return;
          applyHover(hoveredIdRef.current, false);
          hoveredIdRef.current = id;
          applyHover(id, true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          applyHover(hoveredIdRef.current, false);
          hoveredIdRef.current = null;
          document.body.style.cursor = 'default';
        }}
      />

      <CirculationParticles
        curve={pulmCurve}
        color="#3b82f6"
        playing={circulationPlaying}
        speed={circulationSpeed}
        visible={showPulm}
        radius={Math.min(0.007, Math.max(0.0018, (heroBox?.radius ?? 0.08) * 0.016))}
      />
      <CirculationParticles
        curve={sysCurve}
        color="#e04856"
        playing={circulationPlaying}
        speed={circulationSpeed}
        visible={showSys}
        radius={Math.min(0.007, Math.max(0.0018, (heroBox?.radius ?? 0.08) * 0.016))}
      />
      {module === 'cardio' && stepBeaconPos && (
        <mesh position={stepBeaconPos}>
          <sphereGeometry args={[Math.min(0.012, Math.max(0.0035, (heroBox?.radius ?? 0.08) * 0.03)), 16, 16]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.92} />
        </mesh>
      )}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        minDistance={0.08}
        maxDistance={6.5}
        onStart={() => {
          goalPosRef.current = null;
          goalTargetRef.current = null;
        }}
      />
    </>
  );
}

export function VitalisViewport3D(props: VitalisViewportProps) {
  const [webglOk] = useState(() => hasWebGL());
  const circulationPlaying = useVitalisStore((s) => s.circulationPlaying);

  if (!webglOk) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        <div className="v-card max-w-sm rounded-2xl p-5 text-xs text-[#8a9fb3]">
          WebGL is unavailable on this browser. All verified structures remain browsable in the
          Anatomy Library.
        </div>
      </div>
    );
  }

  return (
    <ViewportErrorBoundary>
      <div className="v-viewport-bg h-full w-full">
        <Canvas
          frameloop={circulationPlaying ? 'always' : 'demand'}
          camera={{ position: [0.3, 0.2, 1.8], fov: 38, near: 0.01, far: 30 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onPointerMissed={() => useVitalisStore.getState().selectMesh(null)}
        >
          <VitalisScene {...props} />
        </Canvas>
      </div>
    </ViewportErrorBoundary>
  );
}
