// Action handlers: Registry ID → real Engine API / CLI execution. Every call is recorded as a job.
import { mkdirSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import os from 'node:os';
import { ACTIONS, INSTALL_STEPS, type A } from '../../packages/actions/registry.ts';
import { api, streamJson, request, demux, DockerError, conn } from './adapters/docker.ts';
import { run } from './lib/exec.ts';
import { startJob, type JobCtx } from './lib/jobs.ts';
import { runHelper, helperMode, checkPassword } from './lib/privileged.ts';
import { WORKSPACE } from './lib/store.ts';

export const LABEL = 'com.hacknyang.dac';
const enc = encodeURIComponent;
const bad = (m: string) => Object.assign(new Error(m), { statusCode: 400 });
const need = (a: A, ...keys: string[]) => keys.forEach((k) => { if (a[k] === undefined || a[k] === '') throw bad(`missing argument: ${k}`); });

/** Workspace paths only — the UI must never read/write arbitrary host files. */
export function wsPath(p: string) {
  const abs = resolve(WORKSPACE, p || '.');
  const rel = relative(WORKSPACE, abs);
  if (rel.startsWith('..') || rel.startsWith('/')) throw bad('path outside workspace');
  return abs;
}

/** Workspace path, or a path inside the working_dir of a Compose project the Engine knows (e.g. one started from an external terminal). */
export async function projectPath(p: string) {
  if (!isAbsolute(p ?? '')) return wsPath(p);
  const abs = resolve(p);
  const inside = (root: string) => { const r = relative(root, abs); return !r.startsWith('..') && !isAbsolute(r); };
  if (inside(WORKSPACE)) return abs;
  const cs: any[] = await api('GET', '/containers/json', { query: { all: 1 } });
  // a label of '/' or the home dir itself would expose everything: require a real project folder
  if (cs.some((c) => { const d = c.Labels?.['com.docker.compose.project.working_dir']; return d && d !== '/' && resolve(d) !== os.homedir() && inside(d); })) return abs;
  throw bad('path is outside the workspace and every known Compose project');
}

function labels(a: A) {
  const l: Record<string, string> = { ...(a.labels ?? {}) };
  if (a.lab) { l[`${LABEL}.managed`] = 'true'; l[`${LABEL}.lab`] = String(a.lab); if (a.step) l[`${LABEL}.step`] = String(a.step); }
  return l;
}

export function parsePort(p: string) {
  // [hostIp:]hostPort:containerPort[/proto]  |  containerPort[/proto]
  const [spec, proto = 'tcp'] = p.split('/');
  const parts = spec.split(':');
  const cport = parts.pop()!;
  const hostPort = parts.pop() ?? '';
  const hostIp = parts.join(':');
  if (!/^\d+$/.test(cport) || (hostPort && !/^\d+$/.test(hostPort))) throw bad(`invalid port: ${p}`);
  return { key: `${cport}/${proto}`, binding: { HostIp: hostIp, HostPort: hostPort } };
}

export function createBody(a: A) {
  const ports: Record<string, { HostIp: string; HostPort: string }[]> = {};
  for (const p of a.ports ?? []) { if (!p) continue; const { key, binding } = parsePort(p); (ports[key] ??= []).push(binding); }
  const mem = (s?: string) => { if (!s) return undefined; const m = /^(\d+(?:\.\d+)?)([bkmg]?)$/i.exec(String(s).trim()); if (!m) throw bad('invalid memory: ' + s); return Math.round(+m[1] * ({ '': 1, b: 1, k: 1024, m: 1024 ** 2, g: 1024 ** 3 } as any)[m[2].toLowerCase()]); };
  const [restartName, maxRetry] = String(a.restart ?? 'no').split(':');
  const cmd = Array.isArray(a.cmd) ? a.cmd : a.cmd ? ['sh', '-c', a.cmd] : undefined;
  return {
    Image: a.image, Cmd: cmd, Entrypoint: a.entrypoint ? [a.entrypoint] : undefined,
    Env: Object.entries(a.env ?? {}).filter(([k]) => k).map(([k, v]) => `${k}=${v}`),
    Labels: labels(a), WorkingDir: a.workdir, User: a.user, Hostname: a.hostname,
    Tty: !!a.it, OpenStdin: !!a.it,
    ExposedPorts: Object.fromEntries(Object.keys(ports).map((k) => [k, {}])),
    Healthcheck: a.healthCmd ? { Test: ['CMD-SHELL', a.healthCmd], Interval: (parseInt(a.healthInterval) || 10) * 1e9 } : undefined,
    HostConfig: {
      PortBindings: ports, PublishAllPorts: !!a.publishAll, Binds: (a.volumes ?? []).filter(Boolean),
      NetworkMode: a.network || undefined, AutoRemove: !!a.rm,
      RestartPolicy: restartName !== 'no' ? { Name: restartName, MaximumRetryCount: maxRetry ? +maxRetry : 0 } : undefined,
      Memory: mem(a.memory), NanoCpus: a.cpus ? Math.round(+a.cpus * 1e9) : undefined, PidsLimit: a.pidsLimit ? +a.pidsLimit : undefined,
      Init: a.init || undefined, ReadonlyRootfs: !!a.readOnly, CapDrop: a.capDrop, CapAdd: a.capAdd,
      SecurityOpt: a.noNewPrivileges ? ['no-new-privileges'] : undefined, Privileged: !!a.privileged,
      LogConfig: a.logDriver ? { Type: a.logDriver, Config: {} } : undefined,
    },
    NetworkingConfig: a.network && a.aliases?.length ? { EndpointsConfig: { [a.network]: { Aliases: a.aliases } } } : undefined,
  };
}

const splitRef = (image: string) => {
  const at = image.indexOf('@'); if (at > 0) return { fromImage: image, tag: undefined };
  const i = image.lastIndexOf(':'); const slash = image.lastIndexOf('/');
  return i > slash ? { fromImage: image.slice(0, i), tag: image.slice(i + 1) } : { fromImage: image, tag: 'latest' };
};

/** Pull with per-layer progress events. */
export async function pull(image: string, ctx?: JobCtx, platform?: string) {
  const layers: Record<string, { status: string; current?: number; total?: number }> = {};
  let last = 0;
  await streamJson('POST', '/images/create', { query: { ...splitRef(image), platform } }, (o) => {
    if (o.error) throw new DockerError(o.error, 500, 'pull_failed');
    if (o.id && o.status) layers[o.id] = { status: o.status, current: o.progressDetail?.current, total: o.progressDetail?.total };
    if (!o.progressDetail?.current) ctx?.log(`${o.id ? o.id + ': ' : ''}${o.status}${o.progress ? '' : ''}\n`);
    const now = Date.now();
    if (now - last > 250) { last = now; ctx?.step({ id: 'layers', status: 'running', title: JSON.stringify(layers) }); }
  }, ctx?.signal);
  ctx?.step({ id: 'layers', status: 'success', title: JSON.stringify(layers) });
}

export async function runContainer(a: A, ctx?: JobCtx) {
  need(a, 'image');
  const body = createBody(a);
  let c;
  try { c = await api('POST', '/containers/create', { query: { name: a.name }, body }); }
  catch (e) {
    if ((e as DockerError).status !== 404 || !/No such image/i.test((e as Error).message)) throw e;
    ctx?.log(`Unable to find image '${a.image}' locally → pull\n`);
    await pull(a.image, ctx, a.platform);
    c = await api('POST', '/containers/create', { query: { name: a.name }, body });
  }
  await api('POST', `/containers/${c.Id}/start`);
  return { id: c.Id, warnings: c.Warnings };
}

/** Run a throwaway helper container and return its output (network test, volume browse/backup). */
export async function oneShot(image: string, cmd: string[], host: A = {}, lab = 'tools') {
  const a = { image, cmd, labels: { [`${LABEL}.managed`]: 'true', [`${LABEL}.lab`]: lab } };
  const body: any = createBody(a); body.Cmd = cmd; Object.assign(body.HostConfig, host);
  let c;
  try { c = await api('POST', '/containers/create', { body }); }
  catch (e) { if ((e as DockerError).status !== 404) throw e; await pull(image); c = await api('POST', '/containers/create', { body }); }
  try {
    await api('POST', `/containers/${c.Id}/start`);
    const w = await api('POST', `/containers/${c.Id}/wait`, { timeoutMs: 120000 });
    const res = await request('GET', `/containers/${c.Id}/logs`, { query: { stdout: 1, stderr: 1 } });
    let out = '';
    const feed = demux((s) => (out += s));
    await new Promise<void>((r) => { res.on('data', feed); res.on('end', r); });
    return { code: w.StatusCode as number, out };
  } finally { await api('DELETE', `/containers/${c.Id}`, { query: { force: 1 } }).catch(() => {}); }
}

/** docker CLI with argv array; streams into the job log. */
export async function dockerCli(args: string[], ctx?: JobCtx, o: { cwd?: string; input?: string; allowFail?: boolean } = {}) {
  const r = await run('docker', args, { cwd: o.cwd, input: o.input, onData: (s) => ctx?.log(s), signal: ctx?.signal, env: { DOCKER_CLI_HINTS: 'false' } });
  if (r.code !== 0 && !o.allowFail) throw Object.assign(new Error((r.stderr || r.stdout).trim().split('\n').slice(-3).join('\n') || `docker exited ${r.code}`), { exitCode: r.code, stdout: r.stdout, stderr: r.stderr });
  return r;
}

const composeBase = async (a: A) => {
  const dir = await projectPath(a.dir);
  return { dir, args: ['compose', ...(a.project ? ['-p', a.project] : []), ...[a.file ?? []].flat().flatMap((f: string) => ['-f', f]), ...(a.profiles ?? []).flatMap((p: string) => ['--profile', p])] };
};

type Handler = (a: A, ctx: JobCtx, pw?: string) => Promise<unknown>;
const ctrl = (v: string): Handler => async (a) => api('POST', `/containers/${enc(a.id ?? a.name)}/${v}`, { query: v === 'kill' ? { signal: a.signal } : v === 'stop' ? { t: a.t } : undefined });

export const handlers: Record<string, Handler> = {
  'container.run': (a, ctx) => runContainer(a, ctx),
  'container.start': ctrl('start'), 'container.stop': ctrl('stop'), 'container.restart': ctrl('restart'),
  'container.pause': ctrl('pause'), 'container.unpause': ctrl('unpause'), 'container.kill': ctrl('kill'),
  'container.remove': (a) => api('DELETE', `/containers/${enc(a.id ?? a.name)}`, { query: { force: a.force ? 1 : 0, v: a.volumes ? 1 : 0 } }),
  'container.rename': (a) => api('POST', `/containers/${enc(a.id ?? a.name)}/rename`, { query: { name: a.newName } }),
  'container.update': (a) => {
    const b = createBody({ image: 'x', memory: a.memory, cpus: a.cpus, restart: a.restart }).HostConfig;
    return api('POST', `/containers/${enc(a.id ?? a.name)}/update`, { body: { Memory: b.Memory, MemorySwap: b.Memory, NanoCpus: b.NanoCpus, RestartPolicy: b.RestartPolicy } });
  },
  'container.exec': async (a, ctx) => {
    need(a, 'cmd');
    const { execCollect } = await import('./adapters/docker.ts');
    const r = await execCollect(a.id ?? a.name, ['sh', '-c', a.cmd]);
    ctx.log(r.out);
    if (r.code !== 0) throw Object.assign(new Error(`exit code ${r.code}`), { exitCode: r.code });
    return r;
  },
  'container.commit': (a) => { const { fromImage, tag } = splitRef(a.repo); return api('POST', '/commit', { query: { container: a.id ?? a.name, repo: fromImage, tag } }); },
  'container.prune': (a) => api('POST', '/containers/prune', { query: a.label ? { filters: { label: [a.label] } } : undefined }),
  'image.pull': (a, ctx) => { need(a, 'image'); return pull(a.image, ctx, a.platform); },
  'image.remove': (a) => api('DELETE', `/images/${enc(a.image)}`, { query: { force: a.force ? 1 : 0 } }),
  'image.tag': (a) => { const { fromImage, tag } = splitRef(a.target); return api('POST', `/images/${enc(a.image)}/tag`, { query: { repo: fromImage, tag } }); },
  'image.push': async (a, ctx) => {
    const { fromImage, tag } = splitRef(a.image);
    await streamJson('POST', `/images/${enc(fromImage)}/push`, { query: { tag }, headers: { 'X-Registry-Auth': Buffer.from('{}').toString('base64') } }, (o) => {
      if (o.error) throw new DockerError(o.error, 500); if (o.status && !o.progressDetail?.current) ctx.log(`${o.id ? o.id + ': ' : ''}${o.status}\n`);
    }, ctx.signal);
  },
  'image.prune': (a) => api('POST', '/images/prune', { query: { filters: a.all ? { dangling: ['false'] } : undefined } }),
  'network.create': (a) => api('POST', '/networks/create', { body: {
    Name: a.name, Driver: a.driver || 'bridge', Internal: !!a.internal, EnableIPv6: !!a.ipv6 || undefined, Labels: labels(a),
    IPAM: a.subnet ? { Config: [{ Subnet: a.subnet, Gateway: a.gateway || undefined, IPRange: a.ipRange || undefined }] } : undefined,
    Options: a.parent ? { parent: a.parent } : undefined } }),
  'network.remove': (a) => api('DELETE', `/networks/${enc(a.id ?? a.name)}`),
  'network.connect': (a) => api('POST', `/networks/${enc(a.network)}/connect`, { body: { Container: a.container, EndpointConfig: { Aliases: a.aliases, IPAMConfig: a.ip ? { IPv4Address: a.ip } : undefined } } }),
  'network.disconnect': (a) => api('POST', `/networks/${enc(a.network)}/disconnect`, { body: { Container: a.container, Force: !!a.force } }),
  'network.prune': () => api('POST', '/networks/prune'),
  'network.test': async (a, ctx) => {
    need(a, 'network', 'target');
    if (!/^[\w.:-]+$/.test(a.target)) throw bad('invalid target');
    if (a.kind === 'tcp' && !/^\d{1,5}$/.test(String(a.port))) throw bad('invalid port');
    const cmd = a.kind === 'dns' ? ['nslookup', a.target] : a.kind === 'http' ? ['wget', '-qO-', '-T', '3', `http://${a.target}`] : a.kind === 'tcp' ? ['nc', '-z', '-w', '3', a.target, String(a.port)] : ['ping', '-c', '2', '-W', '2', a.target];
    // network = 'container:<name>' joins that container's network namespace, so DNS and routes are exactly what it sees
    const r = await oneShot('busybox', cmd, { NetworkMode: a.network });
    ctx.log(r.out);
    return { ok: r.code === 0, ...r };
  },
  'volume.create': (a) => api('POST', '/volumes/create', { body: { Name: a.name, Driver: a.driver || 'local', Labels: labels(a), DriverOpts: a.driverOpts } }),
  'volume.remove': (a) => api('DELETE', `/volumes/${enc(a.name)}`, { query: { force: a.force ? 1 : 0 } }),
  'volume.prune': (a) => api('POST', '/volumes/prune', { query: a.all ? { filters: { all: ['true'] } } : undefined }),
  'volume.backup': async (a, ctx) => {
    need(a, 'name');
    const dir = join(WORKSPACE, 'backups'); mkdirSync(dir, { recursive: true });
    const file = `${a.name}-${new Date().toISOString().replace(/[:.]/g, '-')}.tar.gz`;
    // run as the host user so the backup file is owned by them, not root
    const r = await oneShot('busybox', ['tar', 'czf', `/backup/${file}`, '-C', '/data', '.'], { Binds: [`${a.name}:/data:ro`, `${dir}:/backup`] });
    await oneShot('busybox', ['chown', `${os.userInfo().uid}:${os.userInfo().gid}`, `/backup/${file}`], { Binds: [`${dir}:/backup`] });
    ctx.log(r.out + `\n→ ${join(dir, file)}\n`);
    if (r.code) throw new Error('backup failed');
    return { file: join(dir, file) };
  },
  'volume.restore': async (a, ctx) => {
    need(a, 'name', 'file');
    if (!/^[\w.-]+\.tar\.gz$/.test(a.file)) throw bad('invalid backup file');
    const dir = join(WORKSPACE, 'backups');
    const r = await oneShot('busybox', ['tar', 'xzf', `/backup/${a.file}`, '-C', '/data'], { Binds: [`${a.name}:/data`, `${dir}:/backup:ro`] });
    ctx.log(r.out || 'restored\n');
    if (r.code) throw new Error('restore failed');
  },
  'build.run': async (a, ctx) => {
    const cwd = await projectPath(a.dir);
    const args = ['buildx', 'build', '--load', '--progress=plain', ...(a.tag ? ['-t', a.tag] : []), ...(a.file ? ['-f', a.file] : []), ...(a.target ? ['--target', a.target] : []),
      ...(a.platform ? ['--platform', a.platform] : []), ...(a.noCache ? ['--no-cache'] : []),
      ...Object.entries(a.buildArgs ?? {}).flatMap(([k, v]) => ['--build-arg', `${k}=${v}`]),
      '--label', `${LABEL}.managed=true`, ...(a.lab ? ['--label', `${LABEL}.lab=${a.lab}`] : []), '--metadata-file', join(cwd, '.dac-build-meta.json'), a.context ?? '.'];
    const t0 = Date.now();
    await dockerCli(args, ctx, { cwd });
    return { ms: Date.now() - t0 };
  },
  'build.check': async (a, ctx) => {
    const cwd = await projectPath(a.dir);
    const r = await dockerCli(['build', '--check', ...(a.file ? ['-f', a.file] : []), '.'], ctx, { cwd, allowFail: true });
    return { code: r.code, output: r.stdout + r.stderr };
  },
  'builder.prune': (a, ctx) => dockerCli(['buildx', 'prune', '-f', ...(a.all ? ['--all'] : [])], ctx),
  'compose.config': async (a) => {
    const { dir, args } = await composeBase(a);
    const r = await dockerCli([...args, 'config', '--format', 'json'], undefined, { cwd: dir, allowFail: true });
    if (r.code !== 0) return { ok: false, error: r.stderr || r.stdout };
    // `config --hash "*"` = the hash Compose compares with each container's com.docker.compose.config-hash label
    const h = await dockerCli([...args, 'config', '--hash', '*'], undefined, { cwd: dir, allowFail: true });
    const hashes = Object.fromEntries(h.stdout.split('\n').filter(Boolean).map((l) => l.trim().split(/\s+/)));
    return { ok: true, model: JSON.parse(r.stdout), warnings: r.stderr, hashes };
  },
  ...Object.fromEntries((['up', 'down', 'stop', 'start', 'restart', 'pull', 'build'] as const).map((v) => [`compose.${v}`, (async (a, ctx) => {
    const { dir, args } = await composeBase(a);
    const extra = v === 'up' ? ['-d', ...(a.build ? ['--build'] : []), ...(a.wait ? ['--wait'] : []), ...(a.forceRecreate ? ['--force-recreate'] : []), ...(a.removeOrphans ? ['--remove-orphans'] : [])]
      : v === 'down' ? [...(a.volumes ? ['--volumes'] : []), ...(a.removeOrphans ? ['--remove-orphans'] : [])] : [];
    return dockerCli([...args, v, ...extra], ctx, { cwd: dir });
  }) as Handler])),
  'registry.login': async (a, ctx) => { need(a, 'username', 'password'); const r = await dockerCli(['login', '-u', a.username, '--password-stdin', ...(a.server ? [a.server] : [])], ctx, { input: a.password }); return { ok: r.code === 0 }; },
  'registry.logout': (a, ctx) => dockerCli(['logout', ...(a.server ? [a.server] : [])], ctx),
  'system.prune': async (a) => {
    const out: Record<string, unknown> = {};
    out.containers = await api('POST', '/containers/prune');
    out.networks = await api('POST', '/networks/prune');
    out.images = await api('POST', '/images/prune', { query: a.all ? { filters: { dangling: ['false'] } } : undefined });
    out.build = await api('POST', '/build/prune').catch(() => null);
    if (a.volumes) out.volumes = await api('POST', '/volumes/prune');
    return out;
  },
  'lab.cleanup': async (a, ctx) => {
    const f = { label: [`${LABEL}.managed=true`, ...(a.lab ? [`${LABEL}.lab=${a.lab}`] : [])] };
    const cs = await api('GET', '/containers/json', { query: { all: 1, filters: f } });
    for (const c of cs) { ctx.log(`rm container ${c.Names[0]}\n`); await api('DELETE', `/containers/${c.Id}`, { query: { force: 1, v: 1 } }); }
    const ns = await api('GET', '/networks', { query: { filters: f } });
    for (const n of ns) { ctx.log(`rm network ${n.Name}\n`); await api('DELETE', `/networks/${n.Id}`).catch((e) => ctx.log(`  skip: ${e.message}\n`)); }
    if (a.volumes) { const vs = await api('GET', '/volumes', { query: { filters: f } }); for (const v of vs.Volumes ?? []) { ctx.log(`rm volume ${v.Name}\n`); await api('DELETE', `/volumes/${enc(v.Name)}`).catch((e) => ctx.log(`  skip: ${e.message}\n`)); } }
    return { containers: cs.length, networks: ns.length };
  },
  'context.use': (a, ctx) => dockerCli(['context', 'use', a.name], ctx),
  // ── root actions via Privileged Helper
  'install.apt': async (a, ctx, pw) => {
    for (const s of INSTALL_STEPS) ctx.step({ id: s.id, status: 'pending', title: s.title.ko, cmd: s.id === 'packages' && a.version ? `sudo apt install docker-ce=${a.version} …` : s.cmd });
    const from = Math.max(0, INSTALL_STEPS.findIndex((s) => s.id === a.from));
    for (const [i, s] of INSTALL_STEPS.entries()) {
      if (i < from || (s.id === 'group' && a.skipGroup)) { ctx.step({ id: s.id, status: 'skipped' }); continue; }
      ctx.step({ id: s.id, status: 'running' });
      ctx.log(`\n━━ [${i + 1}/${INSTALL_STEPS.length}] ${s.title.ko}\n`);
      const t0 = Date.now();
      try {
        if (s.helper) await runHelper(s.helper, s.id === 'packages' ? a.version : undefined, pw, (d) => ctx.log(d), ctx.signal);
        else { const { negotiate } = await import('./adapters/docker.ts'); const v = await negotiate(); ctx.log(`GET /version → Engine ${v.Version}, API ${v.ApiVersion} (min ${v.MinAPIVersion})\n`); }
        ctx.step({ id: s.id, status: 'success', ms: Date.now() - t0 });
      } catch (e) {
        if (s.id === 'dac') { ctx.log(`DAC가 아직 socket에 접근할 수 없습니다: ${(e as Error).message}\n→ docker 그룹은 새 로그인 세션부터 적용됩니다. DAC 재시작(sg docker) 버튼 또는 재로그인 후 다시 확인하세요.\n`); ctx.step({ id: s.id, status: 'failed', ms: Date.now() - t0 }); return { needsRelogin: true }; }
        ctx.step({ id: s.id, status: 'failed', ms: Date.now() - t0 }); throw e;
      }
    }
    return { ok: true };
  },
  ...Object.fromEntries(['postinstall.docker-group', 'postinstall.fix-dotdocker', 'uninstall.purge', 'uninstall.data', 'uninstall.repo', 'daemon.restore', 'firewall.inspect', 'journal.docker', 'rootless.linger']
    .map((id) => [id, (async (_a, ctx, pw) => runHelper(id, undefined, pw, (d) => ctx.log(d), ctx.signal)) as Handler])),
  ...Object.fromEntries(['start', 'stop', 'restart', 'enable', 'disable'].map((v) => [`service.${v}`, (async (a, ctx, pw) => runHelper(`service.${v}`, a.unit ?? 'docker', pw, (d) => ctx.log(d), ctx.signal)) as Handler])),
  'daemon.apply': async (a, ctx, pw) => {
    const { writeFileSync, unlinkSync } = await import('node:fs');
    const parsed = typeof a.json === 'string' ? JSON.parse(a.json) : a.json;
    for (const [k, v] of Object.entries(parsed['log-opts'] ?? {})) if (typeof v !== 'string') throw bad(`log-opts.${k} 값은 문자열이어야 합니다 (예: "${v}")`);
    const tmp = `/tmp/dac-daemon-${process.pid}-${Date.now()}.json`;
    writeFileSync(tmp, JSON.stringify(parsed, null, 2) + '\n', { mode: 0o644 });
    try { return await runHelper('daemon.apply', tmp, pw, (d) => ctx.log(d), ctx.signal); } finally { try { unlinkSync(tmp); } catch { /* */ } }
  },
};

/** Execute an action as a job. Returns immediately for long jobs; awaits short ones. */
export async function execute(id: string, args: A, password?: string) {
  const def = ACTIONS[id];
  const h = handlers[id];
  if (!def || !h) throw Object.assign(new Error(`unknown action: ${id}`), { statusCode: 404 });
  const cleanArgs = { ...args }; delete cleanArgs.password;
  if (def.privilege === 'root' && (await helperMode()) === 'password' && !(await checkPassword(password ?? '')))
    throw Object.assign(new Error('sudo 비밀번호가 올바르지 않습니다'), { statusCode: 401, code: 'bad_password' });
  const job = startJob({ action: id, title: def.title.ko, privilege: def.privilege, risk: def.risk, cli: def.cli(cleanArgs), api: def.api ? `${def.api(cleanArgs)}  (API v${conn().apiVersion ?? '?'})` : '', args: cleanArgs },
    (ctx) => h(args, ctx, password));
  if (def.job) return { jobId: job.id };
  try { return { jobId: job.id, result: await job.done }; }
  catch (e) { throw Object.assign(e as Error, { jobId: job.id }); }
}
