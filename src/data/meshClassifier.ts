import { ANATOMY_REGISTRY } from './anatomyRegistry';
import type { LoadedMeshInfo, OxygenationType, VitalisModule } from '../types/vitalis';

export function normalizeRawName(raw: string): string {
  return raw.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
}

export function formatMeshName(raw: string): string {
  const trimmed = normalizeRawName(raw).replace(/\s*\(\/\/.*?\)/g, '').trim();
  if (trimmed.endsWith('.l')) return `${trimmed.slice(0, -2)} (Left)`;
  if (trimmed.endsWith('.r')) return `${trimmed.slice(0, -2)} (Right)`;
  return trimmed;
}

export function matchRegistryId(module: VitalisModule, rawName: string): string | null {
  const lower = normalizeRawName(rawName).toLowerCase();
  for (const entry of ANATOMY_REGISTRY) {
    if (entry.module !== module) continue;
    if (entry.id === 'thalamus' && lower.includes('hypothalamus')) continue;
    if (entry.id === 'cerebellum' && lower.includes('spinocerebell')) continue;
    if ((entry.id === 'lv' || entry.id === 'rv') && (lower.includes('papillary') || lower.includes('vein'))) continue;
    if (entry.meshMatchers.some((m) => lower.includes(m))) {
      return entry.id;
    }
  }
  return null;
}

export function classifyCardioMesh(rawName: string): {
  subGroup: LoadedMeshInfo['subGroup'];
  oxygenation: OxygenationType;
  isHeartLocal: boolean;
  isCerebralVessel: boolean;
} {
  const l = normalizeRawName(rawName).toLowerCase();

  // Cerebral arterial / Circle of Willis & dural sinuses (shared with VITALIS NEURO)
  const isCerebralArtery =
    l.includes('anterior cerebral artery') ||
    l.includes('middle cerebral artery') ||
    l.includes('posterior cerebral artery') ||
    l.includes('anterior communicating') ||
    l.includes('posterior communicating') ||
    l.includes('basilar artery') ||
    l.includes('internal carotid') ||
    l.includes('vertebral artery');
  const isDuralSinus =
    l.includes('sagittal sinus') ||
    l.includes('straight sinus') ||
    l.includes('transverse sinus') ||
    l.includes('sigmoid sinus') ||
    l.includes('cavernous sinus') ||
    l.includes('occipital sinus') ||
    l.includes('petrosal sinus') ||
    l.includes('intercavernous');

  if (isCerebralArtery) return { subGroup: 'cerebral-artery', oxygenation: 'oxygenated', isHeartLocal: false, isCerebralVessel: true };
  if (isDuralSinus) return { subGroup: 'cerebral-vein', oxygenation: 'deoxygenated', isHeartLocal: false, isCerebralVessel: true };

  // Heart valves
  if (l.includes('valve') || l.includes('coronary leaflet') || l.includes('non-coronary leaflet')) {
    return {
      subGroup: 'heart-valve',
      oxygenation: l.includes('pulmonary') || l.includes('right atrioventricular') ? 'deoxygenated' : 'oxygenated',
      isHeartLocal: true,
      isCerebralVessel: false,
    };
  }
  if (l.includes('papillary muscle')) {
    return { subGroup: 'heart-papillary', oxygenation: 'mixed', isHeartLocal: true, isCerebralVessel: false };
  }
  if (l.includes('right atrium') || l.includes('right ventricle')) {
    return { subGroup: 'heart-chamber', oxygenation: 'deoxygenated', isHeartLocal: true, isCerebralVessel: false };
  }
  if (l.includes('left atrium') || l.includes('left ventricle')) {
    return { subGroup: 'heart-chamber', oxygenation: 'oxygenated', isHeartLocal: true, isCerebralVessel: false };
  }
  if (l.includes('coronary') || l.includes('vein of left ventricle') || l.includes('cardiac vein')) {
    return {
      subGroup: 'heart-coronary',
      oxygenation: l.includes('sinus') || l.includes('vein') ? 'deoxygenated' : 'oxygenated',
      isHeartLocal: true,
      isCerebralVessel: false,
    };
  }
  if (
    l.includes('ascending aorta') ||
    l.includes('aortic arch') ||
    l.includes('pulmonary trunk') ||
    l.includes('pulmonary artery') ||
    l.includes('pulmonary vein') ||
    l.includes('superior vena cava') ||
    l.includes('inferior vena cava (thoracic')
  ) {
    const oxy: OxygenationType =
      l.includes('pulmonary artery') || l.includes('pulmonary trunk') || l.includes('vena cava')
        ? 'deoxygenated'
        : 'oxygenated';
    return { subGroup: 'heart-great-vessel', oxygenation: oxy, isHeartLocal: true, isCerebralVessel: false };
  }

  const isVein = l.includes('vein') || l.includes('venous') || l.includes('sinus') || l.includes('vena cava');
  return {
    subGroup: isVein ? 'systemic-vein' : 'systemic-artery',
    oxygenation: isVein ? 'deoxygenated' : 'oxygenated',
    isHeartLocal: false,
    isCerebralVessel: false,
  };
}

export function classifyNeuroMesh(rawName: string): {
  subGroup: LoadedMeshInfo['subGroup'];
  isBrainCore: boolean;
} {
  const l = normalizeRawName(rawName).toLowerCase();
  if (l.includes('adenohypophysis') || l.includes('neurohypophysis') || l.includes('pineal gland')) {
    return { subGroup: 'brain-gland', isBrainCore: true };
  }
  if (l.includes('ventricle') || l.includes('aqueduct')) {
    return { subGroup: 'brain-ventricle', isBrainCore: true };
  }
  if (
    l.includes('thalamus') ||
    l.includes('hypothalamus') ||
    l.includes('hippocampus') ||
    l.includes('hippocampal') ||
    l.includes('amygdaloid') ||
    l.includes('caudate nucleus') ||
    l.includes('putamen') ||
    l.includes('globus pallidus') ||
    l.includes('fornix') ||
    l.includes('corpus callosum')
  ) {
    return { subGroup: 'brain-internal', isBrainCore: true };
  }
  if (
    l.includes('spinocerebell') ||
    l.includes('spinothalamic') ||
    l.includes('corticospinal') ||
    l.includes('reticulospinal') ||
    l.includes('vestibulospinal') ||
    l.includes('tectospinal') ||
    l.includes('rubrospinal') ||
    l.includes('spinal cord') ||
    l.includes('spinal nerve') ||
    l.includes('tentorium')
  ) {
    return { subGroup: 'other-nerve', isBrainCore: false };
  }
  if (l.includes('cerebell')) {
    return { subGroup: 'brain-cerebellum', isBrainCore: true };
  }
  if (l.includes('midbrain') || l.includes('pons') || l.includes('medulla oblongata') || l.includes('pyramid of medulla')) {
    return { subGroup: 'brain-stem', isBrainCore: true };
  }
  if (
    l.includes('frontal') ||
    l.includes('parietal') ||
    l.includes('temporal') ||
    l.includes('occipital') ||
    l.includes('central sulcus') ||
    l.includes('gyrus') ||
    l.includes('sulcus') ||
    l.includes('cingul') ||
    l.includes('insula')
  ) {
    return { subGroup: 'brain-lobe', isBrainCore: true };
  }
  return { subGroup: 'other-nerve', isBrainCore: false };
}

export function colorForMesh(subGroup: LoadedMeshInfo['subGroup'], oxygenation: OxygenationType): string {
  if (subGroup === 'heart-valve') return '#e2e8f0';
  if (subGroup === 'heart-papillary') return '#b0414d';
  if (subGroup === 'heart-coronary') return oxygenation === 'deoxygenated' ? '#3b82f6' : '#f43f5e';
  if (subGroup === 'cerebral-artery') return '#e04856';
  if (subGroup === 'cerebral-vein') return '#3b82f6';
  if (subGroup === 'heart-chamber' || subGroup === 'heart-great-vessel') {
    return oxygenation === 'deoxygenated' ? '#3366cc' : '#c93848';
  }
  if (subGroup === 'systemic-artery') return '#d43d4c';
  if (subGroup === 'systemic-vein') return '#3468c8';
  if (subGroup === 'brain-ventricle') return '#38bdf8';
  if (subGroup === 'brain-internal') return '#a78bfa';
  if (subGroup === 'brain-gland') return '#f59e0b';
  if (subGroup === 'brain-cerebellum') return '#c084fc';
  if (subGroup === 'brain-stem') return '#67e8f9';
  return '#b8c4d0';
}
