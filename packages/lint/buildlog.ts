// BuildKit --progress=plain log → steps (used by Build Center).
export interface BStep { n: number; name: string; cached: boolean; done: boolean; error: boolean; sec?: number }
/** Parse BuildKit --progress=plain output into steps. */
export function parseBuildLog(log: string): BStep[] {
  const m = new Map<number, BStep>();
  for (const l of log.split('\n')) {
    const r = /^#(\d+) (.*)$/.exec(l); if (!r) continue;
    const n = +r[1]; const rest = r[2];
    const s = m.get(n) ?? { n, name: '', cached: false, done: false, error: false };
    if (!s.name && !/^(CACHED|DONE|ERROR|sha256|\d+\.\d+ )/.test(rest)) s.name = rest;
    if (rest === 'CACHED') { s.cached = true; s.done = true; }
    const d = /^DONE (\d+(?:\.\d+)?)s/.exec(rest); if (d) { s.done = true; s.sec = +d[1]; }
    if (rest.startsWith('ERROR')) s.error = true;
    m.set(n, s);
  }
  return [...m.values()].filter((s) => s.name);
}
