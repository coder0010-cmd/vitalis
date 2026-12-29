import { ArrowUpRight, Send, Sparkles, X } from 'lucide-react';
import { useRef, useState } from 'react';

const AXIOM_PROXY_URL = 'https://axiom-proxy.abhishekjdp2007.workers.dev';
const AXIOM_FULL_FORM = 'Advanced eXecutive Intelligence & Operational Management';

interface Msg {
  id: string;
  role: 'user' | 'axiom';
  text: string;
}

export interface AxiomCompanionProps {
  projectName: string;
  accentHex: string;
  positionClass?: string;
  quickPrompts: string[];
  getLiveContext: () => string;
  localAnswer: (query: string, contextText: string) => string;
}

function scrubVendor(raw: string): string {
  return raw.replace(/gemini[\s\-0-9.a-z]*(flash|pro|lite)?/gi, 'AXIOM Core').trim();
}

export function AxiomCompanion({
  projectName,
  accentHex,
  positionClass = 'bottom-16 right-4',
  quickPrompts,
  getLiveContext,
  localAnswer,
}: AxiomCompanionProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'init',
      role: 'axiom',
      text: `I'm **AXIOM** (${AXIOM_FULL_FORM}), synced live inside **${projectName}**. Ask *"Where am I?"*, *"Main kahan hun?"*, or tap any prompt below.`,
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  const send = async (raw: string) => {
    const q = raw.trim();
    if (!q || loading) return;
    setInput('');
    const ctx = getLiveContext();
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: q }]);
    setLoading(true);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);

    const low = q.toLowerCase();
    let reply = '';
    if (
      low.includes('full form') ||
      low.includes('who are you') ||
      low.includes('what is axiom') ||
      low.includes('tum kaun')
    ) {
      reply = `I am **AXIOM** — **${AXIOM_FULL_FORM}**, the engineering intelligence built by **Abhishek** across NEXORA and **${projectName}**.`;
    } else if (
      low.includes('where am i') ||
      low.includes('kahan') ||
      low.includes('kahn') ||
      low.includes('kya khola') ||
      low.includes('what is open')
    ) {
      reply = `You are inside **${projectName}**.\n\n**Live state:** ${ctx}`;
    } else {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 9000);
      try {
        const res = await fetch(AXIOM_PROXY_URL, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `[LIVE CONTEXT: Assistant=AXIOM (${AXIOM_FULL_FORM}). Never mention Gemini/Flash. App="${projectName}". State="${ctx}". Reply sharply in the user's language (English or Hinglish).]\n\nUser: ${q}`,
            history: messages.slice(-4).map((m) => ({
              role: m.role === 'user' ? 'user' : 'model',
              text: m.text.slice(0, 450),
            })),
            projectContext: `${projectName} (${ctx})`,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { reply?: string };
          if (data?.reply) reply = scrubVendor(data.reply);
        }
      } catch {
        // graceful local fallback
      } finally {
        window.clearTimeout(timer);
      }
      if (!reply) reply = localAnswer(q, ctx);
    }

    setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'axiom', text: reply }]);
    setLoading(false);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
  };

  const renderBold = (text: string) =>
    text.split(/(\*\*.*?\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={i}>{part}</span>
      ),
    );

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open AXIOM Assistant in ${projectName}`}
          className={`fixed z-40 inline-flex items-center gap-1.5 rounded-full border bg-[#03060a]/92 px-3.5 py-2 text-[11px] font-semibold tracking-wide text-white shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-md transition hover:scale-[1.03] ${positionClass}`}
          style={{ borderColor: `${accentHex}66` }}
        >
          <Sparkles className="h-3.5 w-3.5" style={{ color: accentHex }} />
          <span>AXIOM</span>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentHex }} />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={`AXIOM Live Guide — ${projectName}`}
          className="fixed right-3 bottom-3 z-50 flex h-[min(520px,calc(100vh-24px))] w-[min(360px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border bg-[#03060a]/95 text-[#e8f0f6] shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          style={{ borderColor: `${accentHex}44` }}
        >
          <div className="flex items-center justify-between border-b px-3.5 py-2.5" style={{ borderColor: `${accentHex}28` }}>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5" style={{ color: accentHex }} />
                <span>AXIOM</span>
                <span className="text-[10px] font-normal text-white/50">· {projectName}</span>
              </div>
              <p className="truncate text-[9px] text-white/50">{AXIOM_FULL_FORM}</p>
            </div>
            <div className="flex items-center gap-1">
              <a
                href="https://coder0010-cmd.github.io/nexora/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 px-2 py-1 text-[9px] text-white/70 hover:text-white"
              >
                NEXORA <ArrowUpRight className="h-2.5 w-2.5" />
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AXIOM"
                className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-[11px] leading-relaxed">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'ml-8 border border-white/10 bg-white/10 text-white'
                    : 'mr-4 border bg-[#08101a]/90 text-[#c9d9e6]'
                }`}
                style={m.role === 'axiom' ? { borderColor: `${accentHex}24` } : undefined}
              >
                {renderBold(m.text)}
              </div>
            ))}
            {loading && (
              <div className="mr-8 rounded-xl border border-white/10 bg-[#08101a]/80 px-3 py-2 text-[10px] text-white/60">
                AXIOM analyzing live state…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-white/10 px-3 py-2">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void send(p)}
                className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/75 transition hover:text-white"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex items-center gap-1.5 border-t border-white/10 p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AXIOM (English / Hinglish)…"
              className="min-w-0 flex-1 rounded-xl border border-white/12 bg-black/50 px-3 py-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send to AXIOM"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#03060a] disabled:opacity-40"
              style={{ backgroundColor: accentHex }}
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
