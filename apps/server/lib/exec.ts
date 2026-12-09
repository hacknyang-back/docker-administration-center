// Run programs with argument arrays (never a shell string) to avoid injection.
import { spawn } from 'node:child_process';

export interface RunResult { code: number; stdout: string; stderr: string }
export interface RunOpts { input?: string; cwd?: string; env?: Record<string, string>; onData?: (chunk: string, stream: 'out' | 'err') => void; timeoutMs?: number; signal?: AbortSignal }

export function run(cmd: string, args: string[], o: RunOpts = {}): Promise<RunResult> {
  return new Promise((resolveP) => {
    let stdout = '', stderr = '';
    let p;
    try {
      p = spawn(cmd, args, { cwd: o.cwd, env: { ...process.env, LC_ALL: 'C.UTF-8', ...o.env }, signal: o.signal });
    } catch (e) { return resolveP({ code: 127, stdout: '', stderr: String(e) }); }
    const t = o.timeoutMs ? setTimeout(() => p.kill('SIGTERM'), o.timeoutMs) : null;
    p.stdout.on('data', (d) => { const s = d.toString(); stdout += s; o.onData?.(s, 'out'); });
    p.stderr.on('data', (d) => { const s = d.toString(); stderr += s; o.onData?.(s, 'err'); });
    p.on('error', (e: NodeJS.ErrnoException) => { if (t) clearTimeout(t); resolveP({ code: e.code === 'ENOENT' ? 127 : 1, stdout, stderr: stderr + String(e.message) }); });
    p.on('close', (code) => { if (t) clearTimeout(t); resolveP({ code: code ?? 1, stdout, stderr }); });
    // a child that exits before reading stdin (sudo refusing early, `docker login` with a bad flag) makes this write EPIPE;
    // unhandled, that error would kill DAC. The exit code above already reports the failure.
    p.stdin.on('error', () => {});
    if (o.input !== undefined) p.stdin.end(o.input); else p.stdin.end();
  });
}

/** Quick capture helper: trimmed stdout or '' on failure. */
export async function sh(cmd: string, args: string[] = [], timeoutMs = 8000): Promise<string> {
  const r = await run(cmd, args, { timeoutMs });
  return r.code === 0 ? r.stdout.trim() : '';
}
