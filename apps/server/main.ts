// DAC server entry. Runs as the normal user, binds 127.0.0.1, guards Host/Origin + session token.
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyWs from '@fastify/websocket';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, TOKEN, getSetting } from './lib/store.ts';
import { apiRoutes } from './routes/api.ts';
import { wsRoutes } from './routes/ws.ts';
import { refreshContext } from './adapters/docker.ts';
import { abortAll } from './lib/jobs.ts';

const PORT = +(process.env.DAC_PORT || getSetting('port', 8002));
// bind address comes only from the operator's environment: a stored setting could be flipped to 0.0.0.0 through the API
const HOST = process.env.DAC_HOST || '127.0.0.1';
const DEV = !!process.env.DAC_DEV;
const allowedHosts = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`, ...(DEV ? ['127.0.0.1:5173', 'localhost:5173'] : []), ...(HOST !== '127.0.0.1' ? [`${HOST}:${PORT}`] : [])]);

export async function build() {
  const app = Fastify({ logger: { level: process.env.DAC_LOG || 'warn' }, bodyLimit: 5 * 1024 * 1024 });
  await app.register(fastifyWs);

  // DNS-rebinding + CSRF guard: Host must be ours; cross-origin requests are rejected; token cookie required for /api and /ws.
  app.addHook('onRequest', async (req, reply) => {
    const host = req.headers.host ?? '';
    if (!allowedHosts.has(host)) return reply.code(421).send({ error: 'invalid_host', message: `Host '${host}' not allowed` });
    const origin = req.headers.origin;
    if (origin && !allowedHosts.has(origin.replace(/^https?:\/\//, ''))) return reply.code(403).send({ error: 'invalid_origin' });
    const url = req.url;
    if (url.startsWith('/?token=') || url.startsWith('/auth')) {
      const t = new URL(url, 'http://x').searchParams.get('token');
      if (t === TOKEN) {
        reply.header('Set-Cookie', `dac_token=${TOKEN}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000`);
        return reply.redirect('/');
      }
    }
    if (url.startsWith('/api/') || url.startsWith('/ws/')) {
      const cookie = /(?:^|;\s*)dac_token=([a-f0-9]+)/.exec(req.headers.cookie ?? '')?.[1];
      const bearer = req.headers.authorization?.replace(/^Bearer /, '');
      if (cookie !== TOKEN && bearer !== TOKEN) return reply.code(401).send({ error: 'unauthorized', message: 'run.sh가 출력한 접속 주소(토큰 포함)로 여세요.' });
    }
  });

  app.setErrorHandler((err: any, _req, reply) => {
    const status = err.statusCode ?? err.status ?? 500;
    reply.code(status >= 400 && status < 600 ? status : 500).send({ error: err.code ?? 'error', message: err.message, jobId: err.jobId });
  });

  await app.register(apiRoutes, { prefix: '/api' });
  await app.register(wsRoutes, { prefix: '/ws' });

  const dist = join(ROOT, 'dist/web');
  if (existsSync(dist)) {
    await app.register(fastifyStatic, { root: dist });
    app.setNotFoundHandler((req, reply) => (req.url.startsWith('/api') ? reply.code(404).send({ error: 'not_found' }) : reply.sendFile('index.html')));
  }
  return app;
}

if (import.meta.main) {
  if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) throw new Error("DAC 포트는 1024~65535 사이의 정수여야 합니다.");
  await refreshContext().catch(() => {});
  process.on('exit', abortAll); // kills running jobs' children; restarted jobs are marked 'interrupted' on the next start
  for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => process.exit(0)); // not SIGHUP: `nohup` must keep working
  const app = await build();
  await app.listen({ port: PORT, host: HOST });
  if (HOST !== '127.0.0.1') console.warn(`⚠ DAC is bound to ${HOST}. Anyone who can reach it controls Docker (= root).`);
  const url = `http://127.0.0.1:${PORT}/?token=${TOKEN}`;
  console.log(`\n  Docker Administration Center\n  관리자 접속 주소 (토큰 포함): ${url}\n`);
  if (process.env.DAC_OPEN_BROWSER === '1' && (process.env.DISPLAY || process.env.WAYLAND_DISPLAY)) {
    const browser = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
    browser.on('error', () => {});
    browser.unref();
  }
}
