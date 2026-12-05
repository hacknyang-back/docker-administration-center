import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react';
import {
  LayoutDashboard, Download, GraduationCap, Network as NetIcon, Box, Layers, Share2, HardDrive, Library, FileCode2, Hammer, Boxes, LayoutTemplate,
  SquareTerminal, Activity, LifeBuoy, ShieldCheck, BookOpen, History, Settings, Info, Search, Sun, Moon, Monitor, PanelLeftClose, PanelLeft, Languages, RefreshCw, X, Lock,
} from 'lucide-react';
import { useRoute, go, useStatus, refreshStatus, toastStore, themeStore, setTheme, applyTheme, paletteOpen, learnPanel, sidebarCollapsed, type Status } from './lib/state';
import { useT, setLang, L } from './lib/i18n';
import { get, useApi } from './lib/api';
import { Logo, Badge, Cmd } from './components/ui';
import { ActionHost, JobDrawer } from './components/actions';
import { loadTrouble } from './components/trouble';

const P = (f: () => Promise<{ default: ComponentType<any> }>) => lazy(f);
export const PAGES: { id: string; group: string; icon: ComponentType<any>; C: ComponentType<any>; docker?: boolean }[] = [
  { id: 'dashboard', group: 'start', icon: LayoutDashboard, C: P(() => import('./pages/Dashboard')) },
  { id: 'install', group: 'start', icon: Download, C: P(() => import('./pages/Install')) },
  { id: 'easy', group: 'start', icon: GraduationCap, C: P(() => import('./pages/Easy')) },
  { id: 'architecture', group: 'understand', icon: NetIcon, C: P(() => import('./pages/Architecture')) },
  { id: 'containers', group: 'operate', icon: Box, C: P(() => import('./pages/Containers')), docker: true },
  { id: 'images', group: 'operate', icon: Layers, C: P(() => import('./pages/Images')), docker: true },
  { id: 'networks', group: 'operate', icon: Share2, C: P(() => import('./pages/Networks')), docker: true },
  { id: 'volumes', group: 'operate', icon: HardDrive, C: P(() => import('./pages/Volumes')), docker: true },
  { id: 'registry', group: 'operate', icon: Library, C: P(() => import('./pages/Registry')) },
  { id: 'dockerfile', group: 'develop', icon: FileCode2, C: P(() => import('./pages/DockerfileStudio')) },
  { id: 'build', group: 'develop', icon: Hammer, C: P(() => import('./pages/Build')), docker: true },
  { id: 'compose', group: 'develop', icon: Boxes, C: P(() => import('./pages/Compose')) },
  { id: 'templates', group: 'develop', icon: LayoutTemplate, C: P(() => import('./pages/Templates')) },
  { id: 'terminal', group: 'observe', icon: SquareTerminal, C: P(() => import('./pages/Terminal')), docker: true },
  { id: 'monitoring', group: 'observe', icon: Activity, C: P(() => import('./pages/Monitoring')), docker: true },
  { id: 'troubleshooting', group: 'observe', icon: LifeBuoy, C: P(() => import('./pages/Troubleshooting')) },
  { id: 'engine', group: 'manage', icon: ShieldCheck, C: P(() => import('./pages/Engine')) },
  { id: 'learn', group: 'learn', icon: BookOpen, C: P(() => import('./pages/Learn')) },
  { id: 'history', group: 'etc', icon: History, C: P(() => import('./pages/HistoryPage')) },
  { id: 'settings', group: 'etc', icon: Settings, C: P(() => import('./pages/SettingsPage')) },
  { id: 'about', group: 'etc', icon: Info, C: P(() => import('./pages/About')) },
];
const GROUPS = ['start', 'understand', 'operate', 'develop', 'observe', 'manage', 'learn', 'etc'] as const;

export default function App() {
  const { t, lang } = useT();
  const route = useRoute();
  const status = useStatus();
  const collapsed = sidebarCollapsed.use();
  useEffect(() => { applyTheme(); loadTrouble(); const i = setInterval(() => refreshStatus(), 10000); return () => clearInterval(i); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); paletteOpen.set(!paletteOpen.get()); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const page = PAGES.find((p) => p.id === route.parts[0]) ?? PAGES[0];
  const { data: prog } = useApi<{ done: number; total: number }>('/progress/summary', 30000);
  useEffect(() => { document.title = `${t(('nav.' + page.id) as any)} · DAC`; }, [page.id, lang]);

  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '')}>
      <aside className="sidebar">
        <a className="brand" href="#/dashboard" aria-label="DAC home" style={{ color: 'inherit', textDecoration: 'none' }}>
          <Logo /><div><b>DAC</b><small>Docker Administration Center</small></div>
        </a>
        <nav className="nav" aria-label="main">
          {GROUPS.map((g) => (
            <div key={g}>
              <h6>{t(('grp.' + g) as any)}</h6>
              {PAGES.filter((p) => p.group === g).map((p) => (
                <a key={p.id} href={'#/' + p.id} className={p.id === page.id ? 'active' : ''} title={t(('nav.' + p.id) as any)} aria-current={p.id === page.id ? 'page' : undefined}>
                  <p.icon aria-hidden="true" /><span>{t(('nav.' + p.id) as any)}</span>
                  {p.id === 'easy' && prog && <span className="pill">{prog.done}/{prog.total}</span>}
                  {p.docker && status && status.engine !== 'ok' && <Lock className="pill" style={{ width: 14, height: 14, marginLeft: 'auto', opacity: .5, background: 'none' }} aria-label="Docker 필요" />}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <button className="btn ghost icon" onClick={() => { const v = !collapsed; localStorage.setItem('dac.collapsed', v ? '1' : '0'); sidebarCollapsed.set(v); }} aria-label="사이드바 접기">{collapsed ? <PanelLeft /> : <PanelLeftClose />}</button>
        </div>
      </aside>
      <header className="topbar">
        <StatusChips s={status} />
        <span className="grow" />
        <button className="btn sm" onClick={() => paletteOpen.set(true)} aria-label="검색"><Search />{!collapsed && <span className="muted">검색</span>}<kbd>Ctrl K</kbd></button>
        <button className="btn ghost icon" onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')} aria-label="Language" title={lang === 'ko' ? 'English' : '한국어'}><Languages /></button>
        <ThemeBtn />
      </header>
      <main className="main" id="main">
        <Suspense fallback={<div className="page muted">{t('c.loading')}</div>}>
          <page.C key={page.id} route={route} />
        </Suspense>
      </main>
      <ActionHost />
      <JobDrawer />
      <LearnPanel />
      <Palette />
      <Toasts />
    </div>
  );
}

function StatusChips({ s }: { s: Status | null }) {
  const { t } = useT();
  if (!s) return <span className="muted small">…</span>;
  const eng = { 'not-installed': ['err', t('st.notInstalled'), 'install'], stopped: ['err', t('st.stopped'), 'install/manage'], 'no-permission': ['warn', t('st.noPerm'), 'troubleshooting/socket-permission'], ok: ['ok', t('st.ok'), 'architecture/real'] }[s.engine] as [any, string, string];
  return (
    <div className="status-chips" role="status">
      <a href={'#/' + eng[2]}><Badge kind={eng[0]}><span className={'dot ' + eng[0]} style={{ width: 7, height: 7, boxShadow: 'none' }} />{eng[1]}</Badge></a>
      {s.version && <a href="#/install/manage"><Badge>Engine {s.version.Version} · API {s.apiVersion}</Badge></a>}
      {s.compose && <Badge>Compose {s.compose}</Badge>}
      {s.buildx && <Badge>Buildx {s.buildx}</Badge>}
      {s.engine !== 'not-installed' && <a href="#/engine/context"><Badge kind={s.contextName !== 'default' ? 'warn' : undefined}>context: {s.contextName}</Badge></a>}
      {s.engine !== 'not-installed' && <Badge kind={s.group.activeInProcess ? 'ok' : s.group.member ? 'warn' : undefined}>docker 그룹: {s.group.activeInProcess ? '적용됨' : s.group.member ? '재로그인 필요' : '미소속'}</Badge>}
      <button className="btn ghost sm icon" onClick={() => refreshStatus(true)} aria-label="상태 새로 고침"><RefreshCw /></button>
    </div>
  );
}

function ThemeBtn() {
  const th = themeStore.use();
  const next = th === 'system' ? 'light' : th === 'light' ? 'dark' : 'system';
  const I = th === 'light' ? Sun : th === 'dark' ? Moon : Monitor;
  return <button className="btn ghost icon" onClick={() => setTheme(next)} aria-label={`테마: ${th}`} title={`테마: ${th}`}><I /></button>;
}

function Toasts() {
  const ts = toastStore.use();
  return <div className="toasts" aria-live="polite">{ts.map((x) => <div key={x.id} className={'toast ' + x.kind}>{x.text}{x.cmd && <code>$ {x.cmd.split('\n')[0]}</code>}</div>)}</div>;
}

/** Ctrl+K: menus, resources, commands (actions), learn modules. */
function Palette() {
  const open = paletteOpen.use();
  const { t } = useT();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [extra, setExtra] = useState<{ label: string; sub: string; href: string }[]>([]);
  useEffect(() => {
    if (!open) return;
    setQ(''); setSel(0);
    (async () => {
      const out: typeof extra = [];
      const [learn, cs, imgs, trouble] = await Promise.all([get('/content/learn').catch(() => []), get('/docker/containers/json?all=1').catch(() => []), get('/docker/images/json').catch(() => []), get('/content/troubleshooting').catch(() => [])]);
      learn.forEach((m: any) => out.push({ label: L(m.title), sub: 'Learning', href: 'learn/' + m.id }));
      cs.forEach((c: any) => out.push({ label: c.Names[0].slice(1), sub: 'container · ' + c.Image, href: 'containers/' + c.Names[0].slice(1) }));
      imgs.forEach((i: any) => (i.RepoTags ?? []).forEach((tag: string) => out.push({ label: tag, sub: 'image', href: 'images/' + encodeURIComponent(tag) })));
      trouble.forEach((x: any) => out.push({ label: L(x.title), sub: 'Troubleshooting', href: 'troubleshooting/' + x.id }));
      const { actionList } = await import('../../../packages/actions/registry');
      actionList.forEach((a) => out.push({ label: L(a.title), sub: 'command · ' + a.cli({ name: '<name>', image: '<image>', id: '<id>' }).split('\n')[0].slice(0, 60), href: 'learn/' + (a.learn?.[0] ?? 'docker-cli') }));
      setExtra(out);
    })();
  }, [open]);
  const items = useMemo(() => {
    const base = PAGES.map((p) => ({ label: t(('nav.' + p.id) as any), sub: 'menu', href: p.id }));
    const all = [...base, ...extra];
    const s = q.trim().toLowerCase();
    return (s ? all.filter((i) => (i.label + ' ' + i.sub).toLowerCase().includes(s)) : base).slice(0, 40);
  }, [q, extra, t]);
  if (!open) return null;
  const pick = (i: number) => { const it = items[i]; if (it) { go(it.href); paletteOpen.set(false); } };
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && paletteOpen.set(false)}>
      <div className="palette" role="dialog" aria-label="검색">
        <input autoFocus placeholder="메뉴, 컨테이너, 이미지, 명령어, 학습 콘텐츠 검색…" value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } else if (e.key === 'Enter') pick(sel); else if (e.key === 'Escape') paletteOpen.set(false); }} />
        <ul>{items.map((it, i) => <li key={i} className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => pick(i)}><span className="ellipsis">{it.label}</span><small className="ellipsis" style={{ maxWidth: 280 }}>{it.sub}</small></li>)}
          {!items.length && <li className="muted">결과 없음</li>}</ul>
      </div>
    </div>
  );
}

/** "이 화면에서 배우기" side panel: learn modules + official references. */
function LearnPanel() {
  const ids = learnPanel.use();
  const [mods, setMods] = useState<any[]>([]);
  const [refs, setRefs] = useState<any[]>([]);
  useEffect(() => { if (ids) Promise.all([get('/content/learn'), get('/content/references')]).then(([l, r]) => { setMods(l.filter((m: any) => ids.includes(m.id))); setRefs(r.filter((x: any) => l.filter((m: any) => ids.includes(m.id)).flatMap((m: any) => m.refs ?? []).includes(x.id))); }); }, [ids]);
  if (!ids) return null;
  return (
    <aside className="drawer" aria-label="이 화면에서 배우기">
      <div className="dh"><BookOpen /><b style={{ flex: 1 }}>이 화면에서 배우기</b><button className="btn ghost icon" onClick={() => learnPanel.set(null)} aria-label="닫기"><X /></button></div>
      <div className="db">
        {mods.map((m) => <a key={m.id} className="card" style={{ padding: 14, display: 'block', color: 'inherit' }} href={'#/learn/' + m.id} onClick={() => learnPanel.set(null)}>
          <div className="row"><b>{L(m.title)}</b><span className="spacer" /><Badge>{m.level}</Badge></div><div className="small muted">{L(m.oneLiner)}</div></a>)}
        {refs.length > 0 && <><h3>공식 레퍼런스</h3>{refs.map((r) => <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="small">{L(r.title)} ↗</a>)}</>}
        <Cmd cmd="docker --help" />
      </div>
    </aside>
  );
}
