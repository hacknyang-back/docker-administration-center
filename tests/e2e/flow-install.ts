// E2E: install wizard opens the root-confirm dialog with CLI preview + password field (no password entered).
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const tok = readFileSync(process.env.HOME + '/.local/share/dac/token', 'utf8').trim();
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs: string[] = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:8002/?token=${tok}`);
await p.evaluate(() => localStorage.removeItem('dac.installJob'));
await p.goto('http://127.0.0.1:8002/#/install/apt'); await p.waitForTimeout(1200);
await p.getByRole('button', { name: /설치 시작|다시 실행/ }).click();
const dlg = p.getByRole('dialog');
await dlg.waitFor();
const ok = (await dlg.getByText('sudo 비밀번호').count()) > 0 && (await dlg.getByText('docker.sources').count()) > 0;
await p.screenshot({ path: process.argv[2] ?? 'install-dialog.png' });
console.log(ok && !errs.length ? 'PASS install dialog' : 'FAIL ' + errs.join(';'));
await b.close(); process.exitCode = ok ? 0 : 1;
