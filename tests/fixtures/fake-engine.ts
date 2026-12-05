// Fake Docker Engine API on a Unix socket — lets UI/E2E run without Docker (27.1 "모의 백엔드").
// Usage: node tests/fixtures/fake-engine.ts /tmp/fake-docker.sock   then   DAC_DOCKER_SOCK=/tmp/fake-docker.sock node apps/server/main.ts
// shortcut: shapes cover the fields DAC reads, not the full Engine API; real-Docker verification is still required.
import http from 'node:http';
import { existsSync, unlinkSync } from 'node:fs';

const SOCK = process.argv[2] ?? '/tmp/dac-fake-docker.sock';
const now = Math.floor(Date.now() / 1000);
const sha = (n: number) => 'sha256:' + n.toString(16).padStart(64, 'a');
const id = (n: number) => n.toString(16).padStart(64, 'c');

const images = [
  { Id: sha(1), RepoTags: ['nginx:alpine'], RepoDigests: ['nginx@sha256:' + 'b'.repeat(64)], Size: 52_000_000, Created: now - 86400 * 5, Labels: {}, Containers: 1 },
  { Id: sha(2), RepoTags: ['dac-app:1.0'], RepoDigests: [], Size: 148_000_000, Created: now - 3600, Labels: { 'com.hacknyang.dac.managed': 'true' }, Containers: 0 },
  { Id: sha(3), RepoTags: ['postgres:16'], RepoDigests: ['postgres@sha256:' + 'd'.repeat(64)], Size: 432_000_000, Created: now - 86400 * 9, Labels: {}, Containers: 1 },
  { Id: sha(4), RepoTags: [], RepoDigests: [], Size: 12_000_000, Created: now - 7200, Labels: {}, Containers: 0 },
];
const nets: any[] = [
  { Name: 'bridge', Id: id(11), Driver: 'bridge', Scope: 'local', Internal: false, EnableIPv6: false, IPAM: { Config: [{ Subnet: '172.17.0.0/16', Gateway: '172.17.0.1' }] }, Labels: {} },
  { Name: 'host', Id: id(12), Driver: 'host', Scope: 'local', Internal: false, IPAM: { Config: [] }, Labels: {} },
  { Name: 'none', Id: id(13), Driver: 'null', Scope: 'local', Internal: false, IPAM: { Config: [] }, Labels: {} },
  { Name: 'shop_back', Id: id(14), Driver: 'bridge', Scope: 'local', Internal: false, IPAM: { Config: [{ Subnet: '172.19.0.0/16', Gateway: '172.19.0.1' }] }, Labels: { 'com.docker.compose.project': 'shop' } },
];
const ctr = (n: number, name: string, image: string, state: string, net: string, ip: string, ports: any[] = [], extra: any = {}) => ({
  Id: id(100 + n), Names: ['/' + name], Image: image, ImageID: images.find((i) => i.RepoTags[0] === image)?.Id ?? sha(1), Command: 'nginx -g daemon off;', Created: now - 600 * n,
  State: state, Status: state === 'running' ? `Up ${n * 5} minutes` + (extra.health ? ` (${extra.health})` : '') : 'Exited (0) 3 minutes ago', Ports: ports,
  Labels: extra.labels ?? {}, Mounts: extra.mounts ?? [], NetworkSettings: { Networks: { [net]: { IPAddress: ip, MacAddress: '02:42:ac:11:00:0' + n, NetworkID: nets.find((x) => x.Name === net)?.Id } } },
});
const cs: any[] = [
  ctr(1, 'dac-web', 'nginx:alpine', 'running', 'bridge', '172.17.0.2', [{ IP: '127.0.0.1', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }], { labels: { 'com.hacknyang.dac.managed': 'true', 'com.hacknyang.dac.lab': 'easy' } }),
  ctr(2, 'shop-db-1', 'postgres:16', 'running', 'shop_back', '172.19.0.2', [], { health: 'healthy', labels: { 'com.docker.compose.project': 'shop', 'com.docker.compose.service': 'db' }, mounts: [{ Type: 'volume', Name: 'shop_db-data', Source: '/var/lib/docker/volumes/shop_db-data/_data', Destination: '/var/lib/postgresql/data' }] }),
  ctr(3, 'old-test', 'dac-app:1.0', 'exited', 'bridge', '', []),
];
const vols: any[] = [
  { Name: 'shop_db-data', Driver: 'local', Mountpoint: '/var/lib/docker/volumes/shop_db-data/_data', Scope: 'local', Labels: { 'com.docker.compose.project': 'shop' }, CreatedAt: new Date(Date.now() - 86400e3).toISOString(), Options: null },
  { Name: 'dac-data', Driver: 'local', Mountpoint: '/var/lib/docker/volumes/dac-data/_data', Scope: 'local', Labels: { 'com.hacknyang.dac.managed': 'true' }, CreatedAt: new Date().toISOString(), Options: null },
];
const inspect = (c: any) => ({
  Id: c.Id, Name: c.Names[0], Created: new Date(c.Created * 1000).toISOString(), RestartCount: 0, LogPath: '',
  State: { Status: c.State, Running: c.State === 'running', Paused: c.State === 'paused', ExitCode: c.State === 'exited' ? 0 : 0, OOMKilled: false, Pid: c.State === 'running' ? 4242 : 0, StartedAt: new Date().toISOString(), FinishedAt: '0001-01-01T00:00:00Z', Health: c.Status.includes('healthy') ? { Status: 'healthy', FailingStreak: 0, Log: [{ ExitCode: 0, Output: 'accepting connections' }] } : undefined },
  Config: { Image: c.Image, Cmd: c.Command.split(' '), Entrypoint: null, Env: ['PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'], Labels: c.Labels, Tty: false, User: '' },
  HostConfig: { RestartPolicy: { Name: 'no' }, Memory: 0, NanoCpus: 0, PortBindings: Object.fromEntries(c.Ports.map((p: any) => [`${p.PrivatePort}/tcp`, [{ HostIp: p.IP, HostPort: String(p.PublicPort) }]])), LogConfig: { Type: 'json-file' }, NetworkMode: Object.keys(c.NetworkSettings.Networks)[0], Privileged: false, ReadonlyRootfs: false, SecurityOpt: null, CapAdd: null },
  NetworkSettings: { Networks: c.NetworkSettings.Networks, Ports: Object.fromEntries(c.Ports.map((p: any) => [`${p.PrivatePort}/tcp`, [{ HostIp: p.IP, HostPort: String(p.PublicPort) }]])) },
  Mounts: c.Mounts,
});

const routes: [string, RegExp, (m: RegExpMatchArray, body: any, q: URLSearchParams, res: http.ServerResponse) => unknown][] = [
  ['GET', /^\/_ping$/, () => 'OK'],
  ['GET', /^\/version$/, () => ({ Version: '29.10.1', ApiVersion: '1.52', MinAPIVersion: '1.40', Os: 'linux', Arch: 'amd64', KernelVersion: '6.8.0-149-generic', Components: [{ Name: 'containerd', Version: 'v2.1.4' }, { Name: 'runc', Version: '1.3.0' }] })],
  ['GET', /^\/info$/, () => ({ ServerVersion: '29.10.1', OperatingSystem: 'Ubuntu 22.04.5 LTS', Containers: cs.length, ContainersRunning: cs.filter((c) => c.State === 'running').length, ContainersPaused: 0, ContainersStopped: cs.filter((c) => c.State === 'exited').length, Images: images.length,
    Driver: 'overlayfs', DriverStatus: [['driver-type', 'io.containerd.snapshotter.v1']], DockerRootDir: '/var/lib/docker', CgroupVersion: '2', CgroupDriver: 'systemd', DefaultRuntime: 'runc', Runtimes: { runc: {} }, LoggingDriver: 'json-file', SecurityOptions: ['name=apparmor', 'name=seccomp,profile=builtin', 'name=cgroupns'],
    RegistryConfig: { Mirrors: [], IndexConfigs: { 'docker.io': { Secure: true } } }, NCPU: 4, MemTotal: 8e9, Name: 'guru-virtual-machine', LiveRestoreEnabled: false, ContainerdCommit: { ID: 'abc' }, RuncCommit: { ID: 'v1.3.0' }, Plugins: { Log: ['json-file', 'local', 'journald'] } })],
  ['GET', /^\/system\/df$/, () => ({ LayersSize: 560_000_000, Images: images.map((i) => ({ ...i, SharedSize: 0 })), Containers: cs.map((c) => ({ ...c, SizeRw: 4096 })), Volumes: vols.map((v, i) => ({ ...v, UsageData: { Size: (i + 1) * 48_000_000, RefCount: i === 0 ? 1 : 0 } })), BuildCache: [{ ID: 'x', Size: 80_000_000, InUse: false }] })],
  ['GET', /^\/containers\/json$/, (_m, _b, q) => (q.get('all') ? cs : cs.filter((c) => c.State === 'running'))],
  ['GET', /^\/containers\/([^/]+)\/json$/, (m, _b, _q, res) => { const c = cs.find((x) => x.Names[0] === '/' + m[1] || x.Id.startsWith(m[1])); if (!c) { res.statusCode = 404; return { message: 'No such container: ' + m[1] }; } return inspect(c); }],
  ['GET', /^\/containers\/([^/]+)\/top$/, () => ({ Titles: ['UID', 'PID', 'PPID', 'CMD'], Processes: [['root', '4242', '4220', 'nginx: master process nginx -g daemon off;'], ['101', '4290', '4242', 'nginx: worker process']] })],
  ['GET', /^\/containers\/([^/]+)\/changes$/, () => [{ Kind: 0, Path: '/etc' }, { Kind: 1, Path: '/etc/nginx/conf.d/default.conf' }, { Kind: 0, Path: '/var/cache/nginx' }]],
  ['GET', /^\/networks$/, () => nets],
  ['GET', /^\/networks\/([^/]+)$/, (m) => { const n = nets.find((x) => x.Id === m[1] || x.Name === m[1]); return { ...n, Containers: Object.fromEntries(cs.filter((c) => c.NetworkSettings.Networks[n?.Name]).map((c) => [c.Id, { Name: c.Names[0].slice(1), IPv4Address: c.NetworkSettings.Networks[n.Name].IPAddress + '/16', MacAddress: c.NetworkSettings.Networks[n.Name].MacAddress }])) }; }],
  ['GET', /^\/volumes$/, () => ({ Volumes: vols, Warnings: null })],
  ['GET', /^\/volumes\/([^/]+)$/, (m) => vols.find((v) => v.Name === decodeURIComponent(m[1]))],
  ['GET', /^\/images\/json$/, () => images],
  ['GET', /^\/images\/(.+)\/json$/, (m, _b, _q, res) => { const r = decodeURIComponent(m[1]); const i = images.find((x) => x.RepoTags.includes(r) || x.RepoTags.includes(r + ':latest') || x.Id === r); if (!i) { res.statusCode = 404; return { message: 'No such image: ' + r }; } return { ...i, Os: 'linux', Architecture: 'amd64', Config: { Cmd: ['nginx', '-g', 'daemon off;'], Entrypoint: ['/docker-entrypoint.sh'], Env: ['PATH=/usr/bin', 'NGINX_VERSION=1.27.3'], ExposedPorts: { '80/tcp': {} }, Labels: { maintainer: 'NGINX' }, User: '', WorkingDir: '' }, RootFS: { Layers: [sha(21), sha(22), sha(23), sha(24)] } }; }],
  ['GET', /^\/images\/(.+)\/history$/, () => [
    { Created: now, CreatedBy: 'CMD ["nginx" "-g" "daemon off;"]', Size: 0 }, { Created: now, CreatedBy: 'EXPOSE map[80/tcp:{}]', Size: 0 },
    { Created: now, CreatedBy: 'COPY 30-tune-worker-processes.sh /docker-entrypoint.d # buildkit', Size: 4620 },
    { Created: now, CreatedBy: 'RUN /bin/sh -c set -x && apk add --no-cache nginx # buildkit', Size: 41_000_000 },
    { Created: now, CreatedBy: 'ENV NGINX_VERSION=1.27.3', Size: 0 }, { Created: now, CreatedBy: '/bin/sh -c #(nop) ADD file:abc in / ', Size: 8_300_000 }]],
  ['POST', /^\/containers\/create$/, (_m, b, q) => { const n = cs.length + 10; const c = ctr(n, q.get('name') ?? 'auto_' + n, b.Image, 'created', b.HostConfig?.NetworkMode || 'bridge', '172.17.0.' + n); c.Labels = b.Labels ?? {}; cs.push(c); return { Id: c.Id, Warnings: [] }; }],
  ['POST', /^\/containers\/([^/]+)\/(start|stop|restart|kill|pause|unpause)$/, (m, _b, _q, res) => { const c = cs.find((x) => x.Id === m[1] || x.Names[0] === '/' + m[1]); if (!c) { res.statusCode = 404; return { message: 'No such container' }; } c.State = m[2] === 'stop' || m[2] === 'kill' ? 'exited' : m[2] === 'pause' ? 'paused' : 'running'; c.Status = c.State === 'running' ? 'Up 1 second' : 'Exited (0) 1 second ago'; res.statusCode = 204; return ''; }],
  ['DELETE', /^\/containers\/([^/]+)$/, (m, _b, _q, res) => { const i = cs.findIndex((x) => x.Id === m[1] || x.Names[0] === '/' + m[1]); if (i >= 0) cs.splice(i, 1); res.statusCode = 204; return ''; }],
  ['POST', /^\/volumes\/create$/, (_m, b) => { const v = { Name: b.Name, Driver: 'local', Mountpoint: `/var/lib/docker/volumes/${b.Name}/_data`, Scope: 'local', Labels: b.Labels ?? {}, CreatedAt: new Date().toISOString() }; vols.push(v); return v; }],
  ['POST', /^\/networks\/create$/, (_m, b) => { const n = { Name: b.Name, Id: id(200 + nets.length), Driver: b.Driver, Scope: 'local', Internal: !!b.Internal, IPAM: { Config: [{ Subnet: '172.2' + nets.length + '.0.0/16', Gateway: '172.2' + nets.length + '.0.1' }] }, Labels: b.Labels ?? {} }; nets.push(n); return { Id: n.Id }; }],
  ['POST', /^\/(containers|images|networks|volumes)\/prune$/, () => ({ SpaceReclaimed: 0 })],
];

if (existsSync(SOCK)) unlinkSync(SOCK);
http.createServer((req, res) => {
  const u = new URL(req.url ?? '/', 'http://x');
  const path = u.pathname.replace(/^\/v\d+\.\d+/, '');
  let raw = '';
  req.on('data', (d) => (raw += d));
  req.on('end', () => {
    // streams
    if (path === '/events') { res.writeHead(200, { 'Content-Type': 'application/json' }); const t = setInterval(() => res.write(JSON.stringify({ Type: 'container', Action: 'exec_start', Actor: { ID: cs[0]?.Id, Attributes: { name: 'dac-web' } }, time: Math.floor(Date.now() / 1000) }) + '\n'), 4000); req.on('close', () => clearInterval(t)); return; }
    if (/\/containers\/[^/]+\/stats$/.test(path)) { res.writeHead(200); let k = 0; const t = setInterval(() => { k++; res.write(JSON.stringify({ cpu_stats: { cpu_usage: { total_usage: 1e9 * k + Math.random() * 3e8 }, system_cpu_usage: 4e10 * k, online_cpus: 4 }, precpu_stats: { cpu_usage: { total_usage: 1e9 * (k - 1) }, system_cpu_usage: 4e10 * (k - 1) }, memory_stats: { usage: 9e6 + Math.random() * 2e6, limit: 8e9, stats: { inactive_file: 1e6 } }, networks: { eth0: { rx_bytes: 1000 * k * k, tx_bytes: 600 * k * k } }, pids_stats: { current: 3 }, blkio_stats: { io_service_bytes_recursive: [{ op: 'read', value: 1e6 }] } }) + '\n'); }, 1000); req.on('close', () => clearInterval(t)); return; }
    if (/\/containers\/[^/]+\/logs$/.test(path)) { res.writeHead(200); const frame = (s: string, t = 1) => { const b = Buffer.from(s); const h = Buffer.alloc(8); h[0] = t; h.writeUInt32BE(b.length, 4); return Buffer.concat([h, b]); }; res.write(frame('/docker-entrypoint.sh: Configuration complete; ready for start up\n')); res.write(frame('2026/12/05 10:00:00 [notice] 1#1: start worker processes\n', 2)); const t = setInterval(() => res.write(frame(`172.17.0.1 - - [${new Date().toISOString()}] "GET / HTTP/1.1" 200 615\n`)), 2000); req.on('close', () => clearInterval(t)); if (u.searchParams.get('follow') !== '1') { clearInterval(t); res.end(); } return; }
    if (/^\/images\/create$/.test(path)) { res.writeHead(200); const L = ['a1b2c3d4e5f6', 'b2c3d4e5f6a1', 'c3d4e5f6a1b2']; res.write(JSON.stringify({ status: `Pulling from library/${u.searchParams.get('fromImage')}`, id: u.searchParams.get('tag') }) + '\n'); let k = 0; const t = setInterval(() => { k++; L.forEach((l, i) => res.write(JSON.stringify({ status: k > 3 + i ? 'Pull complete' : 'Downloading', id: l, progressDetail: { current: Math.min(k, 3 + i) * 1e6, total: (3 + i) * 1e6 } }) + '\n')); if (k > 6) { clearInterval(t); res.end(JSON.stringify({ status: 'Digest: sha256:' + 'e'.repeat(64) }) + '\n' + JSON.stringify({ status: 'Status: Downloaded newer image' }) + '\n'); } }, 300); return; }
    for (const [m, re, fn] of routes) {
      const mt = path.match(re);
      if (m === req.method && mt) {
        let body: any = {}; try { body = raw ? JSON.parse(raw) : {}; } catch { /* */ }
        const out = fn(mt, body, u.searchParams, res);
        if (!res.headersSent) res.setHeader('Content-Type', typeof out === 'string' ? 'text/plain' : 'application/json');
        res.end(typeof out === 'string' ? out : JSON.stringify(out));
        return;
      }
    }
    res.statusCode = 404; res.end(JSON.stringify({ message: `fake-engine: ${req.method} ${path} not implemented` }));
  });
}).listen(SOCK, () => console.log('fake engine on', SOCK));
