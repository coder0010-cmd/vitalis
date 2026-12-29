import { Activity, BookOpen, Brain, Home, Info } from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import { AnatomyLibrary } from './components/AnatomyLibrary';
import { AxiomCompanion } from './components/AxiomCompanion';
import { ExplorerWorkspace } from './components/ExplorerWorkspace';
import { LandingHome } from './components/LandingHome';
import { useVitalisStore } from './store/useVitalisStore';
import type { VitalisRoute } from './types/vitalis';

const NAV_ITEMS: Array<{ id: VitalisRoute; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'cardio', label: 'Cardio', icon: Activity },
  { id: 'neuro', label: 'Neuro', icon: Brain },
  { id: 'library', label: 'Anatomy Library', icon: BookOpen },
  { id: 'about', label: 'About', icon: Info },
];

export function App() {
  const route = useVitalisStore((s) => s.route);
  const setRoute = useVitalisStore((s) => s.setRoute);
  const cardioScope = useVitalisStore((s) => s.cardioScope);
  const neuroScope = useVitalisStore((s) => s.neuroScope);
  const inspectionMode = useVitalisStore((s) => s.inspectionMode);
  const selectedMesh = useVitalisStore((s) => s.selectedMesh);
  const selectedRegistryId = useVitalisStore((s) => s.selectedRegistryId);
  const circulationPlaying = useVitalisStore((s) => s.circulationPlaying);

  return (
    <div className="flex h-full w-full flex-col bg-[#03060a] text-[#e8f0f6]">
      <header className="v-glass z-30 flex h-12 shrink-0 items-center justify-between border-x-0 border-t-0 px-3 sm:px-5">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="flex items-center gap-2 text-left"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#38bdf8]/40 bg-[#38bdf8]/15 font-mono-sci text-[11px] font-bold text-[#67e8f9]">
            V
          </span>
          <span className="font-display text-sm font-semibold tracking-wider text-[#e8f0f6]">
            VITALIS
          </span>
          <span className="hidden font-mono-sci text-[9px] tracking-[0.16em] text-[#7a90a6] uppercase sm:inline">
            // CARDIO &amp; NEURO
          </span>
        </button>

        <nav className="v-scroll flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                  active
                    ? item.id === 'cardio'
                      ? 'bg-[#e04856]/20 text-[#ff9aa4]'
                      : 'bg-[#38bdf8]/20 text-[#7dd3fc]'
                    : 'text-[#8a9fb3] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
                {item.id === 'cardio' || item.id === 'neuro' ? (
                  <span className="sm:hidden">{item.label}</span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="relative min-h-0 flex-1 overflow-hidden">
        {route === 'home' && <LandingHome />}
        {route === 'cardio' && <ExplorerWorkspace key="cardio" module="cardio" />}
        {route === 'neuro' && <ExplorerWorkspace key="neuro" module="neuro" />}
        {route === 'library' && <AnatomyLibrary />}
        {route === 'about' && <AboutPage />}
      </main>
      <AxiomCompanion
        projectName="PROJECT VITALIS"
        accentHex="#38bdf8"
        positionClass={
          route === 'cardio' || route === 'neuro'
            ? 'bottom-16 right-4 lg:bottom-16 lg:right-[332px]'
            : 'bottom-5 right-5'
        }
        quickPrompts={['Where am I?', 'Pulmonary vs Systemic', 'Circle of Willis']}
        getLiveContext={() => {
          const scope = route === 'cardio' ? cardioScope : route === 'neuro' ? neuroScope : route;
          const sel = selectedMesh?.displayName ?? selectedRegistryId ?? 'none';
          return `Route=${route}, Scope=${scope}, Mode=${inspectionMode}, Selected=${sel}, Circulation=${circulationPlaying ? 'PLAYING' : 'PAUSED'}`;
        }}
        localAnswer={(q, ctx) => {
          const l = q.toLowerCase();
          if (l.includes('pulmonary') || l.includes('systemic') || l.includes('flow')) {
            return `**Pulmonary Circuit (blue):** Right Atrium → Tricuspid Valve → Right Ventricle → Pulmonary Valve → Pulmonary Trunk/Arteries → Lung Capillaries (conceptual) → Pulmonary Veins → Left Atrium.\n\n**Systemic Circuit (red):** Left Atrium → Mitral Valve → Left Ventricle → Aortic Valve → Aorta → Body Capillaries (conceptual) → SVC/IVC → Right Atrium.`;
          }
          if (l.includes('willis') || l.includes('circle')) {
            return `The **Circle of Willis** links the anterior circulation (internal carotids → ACA/MCA + ACom) and posterior circulation (vertebrals → basilar → PCA + PCom) around the base of the brain for collateral perfusion.`;
          }
          return `Synced to **PROJECT VITALIS** (${ctx}). Real Z-Anatomy / BodyParts3D meshes; unsegmented textbook structures are flagged **Reference Only**. Educational only, non-diagnostic.`;
        }}
      />
    </div>
  );
}

export default App;
