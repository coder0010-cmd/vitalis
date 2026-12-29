import { AlertTriangle, Database, Layers, Scale } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="v-scroll h-full w-full overflow-y-auto px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-2 border-b border-white/10 pb-5">
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#67e8f9] uppercase">
            PROJECT VITALIS · Scientific Transparency &amp; Licensing
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#e8f0f6] sm:text-3xl">
            About, Dataset Scope &amp; Attribution
          </h1>
          <p className="text-xs leading-relaxed text-[#8a9fb3] sm:text-sm">
            PROJECT VITALIS prioritizes anatomical accuracy and honest disclosure over decorative
            geometry. All 3D organs and vessels are loaded directly from open-source segmented human
            anatomy GLB datasets — zero cartoon stand-ins or invented meshes.
          </p>
        </header>

        <section className="v-card space-y-3 rounded-2xl border-amber-500/30 bg-amber-950/15 p-5">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold">
              Educational Disclaimer (Non-Diagnostic)
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#c9d6e2]">
            This application is built strictly for educational exploration and biomedical
            visualization. It is <strong>NOT</strong> a certified medical device and must not be
            used for clinical diagnosis, surgical planning, or patient care. The blood-flow particle
            paths are directional educational visualizations anchored to real GLB mesh centers, and
            microscopic capillary beds (pulmonary alveolar &amp; systemic tissue beds) are explicitly
            marked as conceptual loops.
          </p>
        </section>

        <section className="v-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[#67e8f9]">
            <Database className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold">Source Dataset Scope &amp; Limits</h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[#9eb2c6]">
            <li>
              • <strong>Bundled assets:</strong> <code>cardiovascular.glb</code> (5.4 MB),{' '}
              <code>nervous.glb</code> (3.7 MB), and <code>visceral.glb</code> (1.8 MB — pituitary
              &amp; pineal glands), decoded locally via bundled Draco WASM files with zero external
              runtime requests.
            </li>
            <li>
              • <strong>Population note:</strong> Based on an adult reference male anatomical model.
              Individual human vascular branching (including completeness of the Circle of Willis)
              varies significantly across populations.
            </li>
            <li>
              • <strong>Transparently flagged unsegmented structures:</strong> Structures such as
              the interatrial/interventricular septa, fossa ovalis, chordae tendineae, pectinate
              muscles, trabeculae carneae, moderator band, pericardial layers, cardiac auricles, and
              internal capsule are <em>not</em> separated as individual meshes in the bundled GLB
              and are labeled <strong>Reference Only</strong> rather than approximated with spheres.
            </li>
            <li>
              • <strong>Cardiac valve pulse:</strong> During live circulation playback, valves apply
              a subtle rhythmic systolic/diastolic pulse to distinguish AV (diastolic opening) from
              semilunar (systolic opening) timing — it is a timing cue rather than a finite-element
              leaflet deformation simulation.
            </li>
          </ul>
        </section>

        <section className="v-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[#67e8f9]">
            <Scale className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold">Open-License Attribution</h2>
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-[#9eb2c6]">
            <p>
              Derivative of open anatomical datasets bundled in{' '}
              <code>public/models/License.txt</code> (non-commercial educational use):
            </p>
            <ul className="space-y-1.5 rounded-xl border border-white/10 bg-[#050b12]/80 p-4 font-mono-sci text-[11px] text-[#bfd2e4]">
              <li>• BodyParts3D — The Database Center for Life Science (CC-BY-SA 2.1 Japan)</li>
              <li>• Z-Anatomy — The open source atlas of anatomy (CC-BY-SA 4.0)</li>
              <li>• Brainder &amp; White matter — University of Washington</li>
              <li>• Cranial Nerves &amp; Foramina — University of Dundee, CAHID (CC-BY 4.0)</li>
              <li>• Inner Ear — University of Dundee School of Medicine (CC-BY-NC-SA 4.0)</li>
              <li>• Kidney — lissiecowley (CC-BY-NC 4.0)</li>
              <li>• Definitions adapted from Wikipedia (CC-BY-SA 3.0 / GFDL), Gray’s Anatomy (42nd ed.), OpenStax A&amp;P 2e, Purves Neuroscience, Kandel Principles</li>
            </ul>
          </div>
        </section>

        <section className="v-card space-y-2 rounded-2xl p-5">
          <div className="flex items-center gap-2 text-[#67e8f9]">
            <Layers className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold">Technology Stack</h2>
          </div>
          <p className="text-xs leading-relaxed text-[#9eb2c6]">
            React 19 · TypeScript · Vite 6 · Three.js · React Three Fiber · Drei · Zustand ·
            Tailwind CSS v4 · Local Draco Decoder · Demand-driven WebGL rendering with real-time
            clipping planes for coronal, sagittal, and axial cross-sections.
          </p>
        </section>
      </div>
    </div>
  );
}
