// Privileged Helper bridge. Default: password from the browser → `sudo -S` for one batch, then dropped.
// Optional: scripts/setup-helper.sh installs a root-owned copy + sudoers rule → `sudo -n` works without a password.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { run } from './exec.ts';
import { ROOT } from './store.ts';

const INSTALLED = '/usr/local/lib/dac/dac-helper.sh';
const LOCAL = join(ROOT, 'privileged/dac-helper.sh');

export async function helperMode(): Promise<'installed' | 'password'> {
  if (existsSync(INSTALLED)) {
    const r = await run('sudo', ['-n', INSTALLED, 'check'], { timeoutMs: 4000 });
    if (r.code === 0) return 'installed';
  }
  return 'password';
}

export class PrivError extends Error { exitCode: number; constructor(m: string, c: number) { super(m); this.exitCode = c; } }

/** Run one helper action. `password` is used once per call and never logged. */
export async function runHelper(action: string, arg: string | undefined, password: string | undefined, onData?: (s: string) => void, signal?: AbortSignal) {
  const mode = await helperMode();
  const args = mode === 'installed'
    ? ['-n', INSTALLED, action, ...(arg ? [arg] : [])]
    : ['-S', '-p', '', '-k', '/bin/bash', LOCAL, action, ...(arg ? [arg] : [])];
  if (mode === 'password' && !password) throw new PrivError('관리자 비밀번호가 필요합니다 (sudo)', 401);
  const r = await run('sudo', args, { input: mode === 'password' ? password + '\n' : undefined, onData: (s) => onData?.(s), signal });
  if (/incorrect password|암호가 틀|Sorry, try again|잘못된 암호/i.test(r.stderr)) throw new PrivError('sudo 비밀번호가 올바르지 않습니다', 401);
  if (r.code !== 0) throw new PrivError(`${action} 실패 (exit ${r.code})`, r.code);
  return r;
}

/** Verify a sudo password without running anything else. */
export async function checkPassword(password: string) {
  // only a rejected/missing password is "wrong password"; e.g. "not in the sudoers file" must surface as itself
  try { await runHelper('check', undefined, password); return true; } catch (e) { if ((e as PrivError).exitCode === 401) return false; throw e; }
}
