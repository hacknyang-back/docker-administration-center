// Local compose.yaml checks with line numbers (docker compose config is authoritative).
import YAML, { isMap } from 'yaml';
export interface LineDiag { line: number; msg: string; severity?: 'error' | 'warning' | 'info' }

const SERVICE_KEYS = new Set(['image', 'build', 'container_name', 'hostname', 'command', 'entrypoint', 'working_dir', 'user', 'labels', 'platform', 'pull_policy', 'environment', 'env_file', 'ports', 'expose', 'networks', 'network_mode', 'extra_hosts', 'dns', 'volumes', 'tmpfs', 'depends_on', 'healthcheck', 'restart', 'stop_signal', 'stop_grace_period', 'init', 'deploy', 'mem_limit', 'cpus', 'ulimits', 'configs', 'secrets', 'develop', 'profiles', 'extends', 'read_only', 'cap_add', 'cap_drop', 'security_opt', 'privileged', 'logging', 'scale', 'gpus', 'post_start', 'pre_stop', 'devices', 'sysctls', 'stdin_open', 'tty', 'shm_size', 'pid', 'ipc', 'models', 'annotations', 'attach', 'cgroup', 'domainname', 'mac_address', 'oom_score_adj', 'runtime', 'storage_opt', 'userns_mode', 'volumes_from', 'links', 'external_links', 'group_add', 'isolation', 'label_file', 'cpu_shares', 'cpuset', 'mem_reservation', 'memswap_limit', 'pids_limit', 'use_api_socket', 'provider']);
const TOP_KEYS = new Set(['name', 'services', 'networks', 'volumes', 'configs', 'secrets', 'include', 'models', 'version']);

/** Local YAML checks with line numbers (docker compose config is authoritative). */
export function lintCompose(text: string): LineDiag[] {
  const out: LineDiag[] = [];
  const lc = (pos?: number) => (pos === undefined ? 1 : text.slice(0, pos).split('\n').length);
  if (/\t/.test(text)) text.split('\n').forEach((l, i) => { if (/^\s*\t/.test(l)) out.push({ line: i + 1, msg: 'YAML 들여쓰기에는 탭을 쓸 수 없습니다 (공백 사용).', severity: 'error' }); });
  const doc = YAML.parseDocument(text);
  for (const e of doc.errors) out.push({ line: lc(e.pos?.[0]), msg: e.message.split('\n')[0], severity: 'error' });
  if (doc.errors.length || !isMap(doc.contents)) return out;
  for (const p of doc.contents.items as any[]) {
    const k = p.key?.value;
    if (k === 'version') out.push({ line: lc(p.key.range?.[0]), msg: 'version 은 더 이상 필요 없는 legacy 항목입니다. 지워도 됩니다.', severity: 'warning' });
    else if (!TOP_KEYS.has(k) && !String(k).startsWith('x-')) out.push({ line: lc(p.key.range?.[0]), msg: `알 수 없는 최상위 키: ${k}`, severity: 'warning' });
  }
  const svcs = doc.get('services', true) as any;
  if (isMap(svcs)) for (const s of svcs.items as any[]) if (isMap(s.value)) for (const p of (s.value.items as any[])) {
    const k = p.key?.value;
    if (!SERVICE_KEYS.has(k) && !String(k).startsWith('x-')) out.push({ line: lc(p.key.range?.[0]), msg: `서비스 ${s.key.value}: 알 수 없는 키 "${k}"${k === 'port' ? ' (ports 아닌가요?)' : k === 'env' ? ' (environment?)' : ''}`, severity: 'warning' });
    if (k === 'ports' && p.value?.items) for (const it of p.value.items) if (typeof it.value === 'number' || (it.type === 'PLAIN' && /^[\d.:]+$/.test(String(it.value)))) out.push({ line: lc(it.range?.[0]), msg: '포트는 문자열로 쓰세요: "8080:80" (YAML 60진수 해석 방지)', severity: 'warning' });
    if (k === 'privileged' && p.value?.value === true) out.push({ line: lc(p.key.range?.[0]), msg: 'privileged: 호스트 전체 권한 — 실습 외에는 피하세요.', severity: 'warning' });
  }
  return out;
}

