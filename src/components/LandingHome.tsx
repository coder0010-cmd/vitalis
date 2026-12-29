import { Activity, ArrowRight, BookOpen, Brain, ShieldCheck } from 'lucide-react';
import { ANATOMY_REGISTRY } from '../data/anatomyRegistry';
import { useVitalisStore } from '../store/useVitalisStore';

export function LandingHome() {
  const setRoute = useVitalisStore((s) => s.setRoute);

  const cardioCount = ANATOMY_REGISTRY.filter((e) => e.module === 'cardio' && e.inSourceMesh).length;
  const cardioRefOnly = ANATOMY_REGISTRY.filter((e) => e.module === 'cardio' && !e.inSourceMesh).length;
  const neuroCount = ANATOMY_REGISTRY.filter((e) => e.module === 'neuro' && e.inSourceMesh).length;
  const neuroRefOnly = ANATOMY_REGISTRY.filter((e) => e.module === 'neuro' && !e.inSourceMesh).length;

  return (
    <div className="v-scroll relative flex h-full w-full flex-col overflow-y-auto px-5 py-8 sm:px-10 sm:py-12">
      {/* Subtle scientific grid backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(56,189,248,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.6) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10">
        {/* Hero */}
        <header className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#38bdf8]/25 bg-[#08101a]/80 px-3 py-1 font-mono-sci text-[10px] tracking-[0.18em] text-[#67e8f9] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
            Z-Anatomy &amp; BodyParts3D · Real Segmented Meshes
          </div>

          <h1 className="font-display text-4xl font-semibold tracking-tight text-[#e8f0f6] sm:text-6xl">
            PROJECT <span className="text-[#38bdf8]">VITALIS</span>
          </h1>
          <p className="text-base text-[#9eb2c6] sm:text-xl">
            Explore the Architecture of Human Life
          </p>
          <p className="max-w-2xl text-xs leading-relaxed text-[#8a9fb3] sm:text-sm">
            An interactive 3D biomedical exploration environment built on verified open-source
            human anatomy meshes — covering cardiac chambers, heart valves, systemic vasculature,
            brain lobes, deep subcortical nuclei, ventricles, and the Circle of Willis.
          </p>
        </header>

        {/* Two Primary Module Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* CARDIO */}
          <button
            type="button"
            onClick={() => setRoute('cardio')}
            className="v-glass group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 text-left transition duration-300 hover:border-[#e04856]/45 sm:p-8"
          >
            <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#e04856]/10 blur-3xl transition duration-500 group-hover:bg-[#e04856]/20" />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e04856]/30 bg-[#e04856]/10 text-[#f06e7a]">
                  <Activity className="h-6 w-6" />
                </span>
                <span className="font-mono-sci text-[10px] tracking-[0.16em] text-[#8a9fb3]">
                  MODULE 01
                </span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold text-[#e8f0f6]">
                  VITALIS CARDIO
                </h2>
                <p className="mt-1 text-xs font-medium tracking-wide text-[#f06e7a]">
                  Cardiovascular Exploration &amp; Hemodynamics
                </p>
              </div>

              <p className="text-xs leading-relaxed text-[#92a6ba] sm:text-sm">
                Inspect all 4 heart chambers, 4 valves with systolic/diastolic pulse, papillary
                muscles, coronary vessels, great trunks, and full systemic arterial/venous trees.
                Run step-by-step Pulmonary and Systemic circulation pathways with cutaway planes.
              </p>

              <div className="flex flex-wrap gap-2 pt-1 font-mono-sci text-[10px]">
                <span className="rounded-lg border border-[#38bdf8]/20 bg-[#08101a]/80 px-2.5 py-1 text-[#b8cce0]">
                  {cardioCount} GLB Groups
                </span>
                <span className="rounded-lg border border-[#e04856]/25 bg-[#e04856]/10 px-2.5 py-1 text-[#f49ca5]">
                  Pulmonary + Systemic Flow
                </span>
                <span className="rounded-lg border border-[#f59e0b]/20 bg-[#f59e0b]/10 px-2.5 py-1 text-[#fcd34d]">
                  {cardioRefOnly} Ref-Only Note
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-medium text-[#e8f0f6]">
              <span>Launch Heart &amp; Vascular Lab</span>
              <ArrowRight className="h-4 w-4 text-[#f06e7a] transition group-hover:translate-x-1" />
            </div>
          </button>

          {/* NEURO */}
          <button
            type="button"
            onClick={() => setRoute('neuro')}
            className="v-glass group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 text-left transition duration-300 hover:border-[#38bdf8]/50 sm:p-8"
          >
            <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#38bdf8]/10 blur-3xl transition duration-500 group-hover:bg-[#38bdf8]/22" />
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 text-[#67e8f9]">
                  <Brain className="h-6 w-6" />
                </span>
                <span className="font-mono-sci text-[10px] tracking-[0.16em] text-[#8a9fb3]">
                  MODULE 02
                </span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold text-[#e8f0f6]">
                  VITALIS NEURO
                </h2>
                <p className="mt-1 text-xs font-medium tracking-wide text-[#67e8f9]">
                  Brain, Deep Nuclei &amp; Cerebral Circulation
                </p>
              </div>

              <p className="text-xs leading-relaxed text-[#92a6ba] sm:text-sm">
                Explore cerebral lobes, corpus callosum, cerebellum, brainstem subdivisions,
                thalamus, hypothalamus, hippocampus, amygdala, basal ganglia, pituitary/pineal
                glands, ventricular CSF cavities, Circle of Willis, and dural venous sinuses.
              </p>

              <div className="flex flex-wrap gap-2 pt-1 font-mono-sci text-[10px]">
                <span className="rounded-lg border border-[#38bdf8]/20 bg-[#08101a]/80 px-2.5 py-1 text-[#b8cce0]">
                  {neuroCount} GLB Groups
                </span>
                <span className="rounded-lg border border-[#38bdf8]/25 bg-[#38bdf8]/10 px-2.5 py-1 text-[#67e8f9]">
                  Circle of Willis + Sinuses
                </span>
                <span className="rounded-lg border border-[#f59e0b]/20 bg-[#f59e0b]/10 px-2.5 py-1 text-[#fcd34d]">
                  {neuroRefOnly} Ref-Only Note
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-medium text-[#e8f0f6]">
              <span>Launch Brain &amp; Neurovascular Lab</span>
              <ArrowRight className="h-4 w-4 text-[#38bdf8] transition group-hover:translate-x-1" />
            </div>
          </button>
        </div>

        {/* Footer Strip */}
        <footer className="flex flex-col gap-3 border-t border-white/10 pt-5 text-[11px] text-[#8a9fb3] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#38bdf8]" />
            <span>
              Educational reference only — not a diagnostic medical device. Unsegmented textbook
              structures are explicitly flagged.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRoute('library')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#08101a]/70 px-3 py-1.5 text-[#c8d8e6] transition hover:border-[#38bdf8]/40 hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#38bdf8]" />
              Anatomy Library
            </button>
            <button
              type="button"
              onClick={() => setRoute('about')}
              className="rounded-lg border border-white/10 bg-[#08101a]/70 px-3 py-1.5 text-[#c8d8e6] transition hover:border-[#38bdf8]/40 hover:text-white"
            >
              Licenses &amp; Scope
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
