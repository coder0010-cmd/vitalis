import { ArrowRight, BookOpen, CheckCircle2, Info, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ANATOMY_REGISTRY } from '../data/anatomyRegistry';
import { useVitalisStore } from '../store/useVitalisStore';
import type { AnatomyEntry } from '../types/vitalis';

export function AnatomyLibrary() {
  const setRoute = useVitalisStore((s) => s.setRoute);
  const selectRegistry = useVitalisStore((s) => s.selectRegistry);
  const setCardioScope = useVitalisStore((s) => s.setCardioScope);
  const setNeuroScope = useVitalisStore((s) => s.setNeuroScope);

  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'all' | 'cardio' | 'neuro'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'glb' | 'ref'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANATOMY_REGISTRY.filter((e) => {
      if (moduleFilter !== 'all' && e.module !== moduleFilter) return false;
      if (statusFilter === 'glb' && !e.inSourceMesh) return false;
      if (statusFilter === 'ref' && e.inSourceMesh) return false;
      if (!q) return true;
      return (
        e.scientificName.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        (e.altNames?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, moduleFilter, statusFilter]);

  const jumpToEntry = (entry: AnatomyEntry) => {
    setRoute(entry.module);
    if (entry.module === 'cardio') {
      const needsFull =
        entry.category === 'Arterial System' || entry.category === 'Venous System';
      setCardioScope(needsFull ? 'vascular' : 'heart');
    } else {
      const needsWillis =
        entry.category === 'Cerebral Arterial Supply' || entry.category === 'Venous Sinuses';
      setNeuroScope(needsWillis ? 'cerebral-vascular' : 'brain');
    }
    selectRegistry(entry.id);
  };

  const totalGlb = ANATOMY_REGISTRY.filter((e) => e.inSourceMesh).length;
  const totalRef = ANATOMY_REGISTRY.length - totalGlb;

  return (
    <div className="v-scroll h-full w-full overflow-y-auto px-5 py-7 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono-sci text-[10px] tracking-[0.18em] text-[#67e8f9] uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Verified Scientific Registry
            </div>
            <h1 className="font-display mt-1 text-2xl font-semibold text-[#e8f0f6] sm:text-3xl">
              Anatomy Library
            </h1>
            <p className="mt-1 text-xs text-[#8a9fb3]">
              {totalGlb} verified GLB-backed anatomical groups · {totalRef} transparently flagged
              reference-only entries (not individually segmented in source GLB).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8a9fb3]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search structures, Latin, roles…"
                className="w-60 rounded-xl border border-white/15 bg-[#08101a]/90 py-2 pr-3 pl-9 text-xs text-[#e8f0f6] placeholder:text-[#667a8e] focus:border-[#38bdf8]/50 focus:outline-none"
              />
            </div>

            <div className="flex rounded-xl border border-white/10 bg-[#08101a]/80 p-0.5 text-[11px]">
              {(['all', 'cardio', 'neuro'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModuleFilter(m)}
                  className={`rounded-lg px-2.5 py-1 capitalize transition ${
                    moduleFilter === m
                      ? 'bg-[#38bdf8]/20 text-[#67e8f9]'
                      : 'text-[#8a9fb3] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex rounded-xl border border-white/10 bg-[#08101a]/80 p-0.5 text-[11px]">
              {(
                [
                  ['all', 'All'],
                  ['glb', 'GLB Verified'],
                  ['ref', 'Ref Only'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStatusFilter(k)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    statusFilter === k
                      ? 'bg-[#38bdf8]/20 text-[#67e8f9]'
                      : 'text-[#8a9fb3] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => {
            const isCardio = entry.module === 'cardio';
            return (
              <div
                key={entry.id}
                className="v-card flex flex-col justify-between rounded-2xl p-4 transition hover:border-[#38bdf8]/35"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono-sci text-[9px] tracking-wider uppercase ${
                        isCardio
                          ? 'bg-[#e04856]/15 text-[#f49ca5]'
                          : 'bg-[#38bdf8]/15 text-[#67e8f9]'
                      }`}
                    >
                      {entry.module} · {entry.category}
                    </span>

                    {entry.inSourceMesh ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-mono-sci text-[9px] text-emerald-300">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        GLB
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 font-mono-sci text-[9px] text-amber-300">
                        <Info className="h-2.5 w-2.5" />
                        Ref Only
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#e8f0f6]">
                      {entry.scientificName}
                    </h2>
                    {entry.altNames && (
                      <p className="text-[10px] italic text-[#7a90a6]">{entry.altNames}</p>
                    )}
                  </div>

                  <p className="text-[11px] leading-relaxed text-[#92a6ba]">{entry.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="truncate font-mono-sci text-[9px] text-[#73889c]">
                    {entry.sourceGlb ?? 'Textbook scope disclosure'}
                  </span>
                  <button
                    type="button"
                    onClick={() => jumpToEntry(entry)}
                    className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#67e8f9] transition hover:text-white"
                  >
                    Open in 3D
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="v-card rounded-2xl p-10 text-center text-xs text-[#8a9fb3]">
            No anatomical entries matched “{query}”.
          </div>
        )}
      </div>
    </div>
  );
}
