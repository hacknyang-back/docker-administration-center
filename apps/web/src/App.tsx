import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react';
import {
  LayoutDashboard, Download, GraduationCap, Network as NetIcon, Box, Layers, Share2, HardDrive, Library, FileCode2, Hammer, Boxes, LayoutTemplate,
  SquareTerminal, Activity, LifeBuoy, ShieldCheck, BookOpen, History, Settings, Info, Search, Sun, Moon, Monitor, PanelLeftClose, PanelLeft, Languages, RefreshCw, X, Lock, Menu,
  CheckCircle2, XCircle, AlertTriangle, CornerDownLeft, ArrowUpDown, BadgeCheck,
} from 'lucide-react';
import { useRoute, go, useStatus, refreshStatus, toastStore, themeStore, setTheme, applyTheme, paletteOpen, learnPanel, sidebarCollapsed, navOpen, type Status } from './lib/state';
import { useT, setLang, L } from './lib/i18n';
import { get, useApi } from './lib/api';
import { DockMark, Badge, Cmd, PageSkeleton } from './components/ui';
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
  { id: 'trust', group: 'etc', icon: BadgeCheck, C: P(() => import('./pages/Trust')) },
  { id: 'about', group: 'etc', icon: Info, C: P(() => import('./pages/About')) },
];
const GROUPS = ['start', 'understand', 'operate', 'develop', 'observe', 'manage', 'learn', 'etc'] as const;

export default function App() {
  const { t, lang } = useT();
  const route = useRoute();
  const status = useStatus();
  const collapsed = sidebarCollapsed.use();
  const drawer = navOpen.use();
  useEffect(() => { applyTheme(); loadTrouble(); const i = setInterval(() => refreshStatus(), 10000); return () => clearInterval(i); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); paletteOpen.set(!paletteOpen.get()); }
      else if (e.key === 'Escape' && navOpen.get()) navOpen.set(false);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const page = PAGES.find((p) => p.id === route.parts[0]) ?? PAGES[0];
  const { data: prog } = useApi<{ done: number; total: number }>('/progress/summary', 30000);
  const { data: meta } = useApi<{ version: string }>('/meta');
  useEffect(() => { document.title = `${t(('nav.' + page.id) as any)} · DAC`; }, [page.id, lang]);
  const toggleCollapse = () => { const v = !collapsed; localStorage.setItem('dac.collapsed', v ? '1' : '0'); sidebarCollapsed.set(v); };

  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '') + (drawer ? ' nav-open' : '')}>
      <aside className="sidebar" id="sidebar">
        <a className="brand" href="#/dashboard" aria-label={t('c.home')} style={{ color: 'inherit', textDecoration: 'none' }}>
          <DockMark /><div><b>HackNyang DAC</b><small>Docker Administration Center</small></div>
        </a>
        <nav className="nav" aria-label={lang === 'en' ? 'Main menu' : '주 메뉴'}>
          {GROUPS.map((g) => (
            <div key={g}>
              <h6>{t(('grp.' + g) as any)}</h6>
              {PAGES.filter((p) => p.group === g).map((p) => (
                <a key={p.id} href={'#/' + p.id} className={p.id === page.id ? 'active' : ''} title={t(('nav.' + p.id) as any)} aria-current={p.id === page.id ? 'page' : undefined}>
                  <p.icon aria-hidden="true" /><span>{t(('nav.' + p.id) as any)}</span>
                  {p.id === 'easy' && prog && <span className="pill">{prog.done}/{prog.total}</span>}
                  {p.docker && status && status.engine !== 'ok' && <Lock className="lock" aria-label={t('c.dockerNeeded')} />}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <button className="btn ghost icon collapse-btn" onClick={toggleCollapse} aria-label={collapsed ? t('c.expand') : t('c.collapse')} title={collapsed ? t('c.expand') : t('c.collapse')}>{collapsed ? <PanelLeft /> : <PanelLeftClose />}</button>
          {meta && <span className="ver">HackNyang DAC v{meta.version}</span>}
        </div>
      </aside>
      <div className="scrim" onClick={() => navOpen.set(false)} aria-hidden="true" />
      <header className="topbar">
        <button className="btn ghost icon menu-btn" onClick={() => navOpen.set(!drawer)} aria-label={t('c.menu')} aria-expanded={drawer} aria-controls="sidebar"><Menu /></button>
        <HostStrip s={status} />
        <span className="grow" />
        <button className="btn sm search-btn" onClick={() => paletteOpen.set(true)} aria-label={t('c.search')}><Search /><span className="muted">{t('c.search')}</span><kbd className="hn-kbd">Ctrl K</kbd></button>
        <button className="btn ghost icon" onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')} aria-label={t('c.lang')} title={t('c.lang')}><Languages /></button>
        <ThemeBtn />
      </header>
      <main className="main" id="main">
        <Suspense fallback={<PageSkeleton />}>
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

/** Host status strip: engine health first (colour + text), then versions as label/value pairs. */
function HostStrip({ s }: { s: Status | null }) {
  const { t } = useT();
  if (!s) return <span className="skel" style={{ width: 220, height: 26 }} aria-label={t('c.loading')} />;
  const eng = { 'not-installed': ['err', t('st.notInstalled'), 'install', XCircle], stopped: ['err', t('st.stopped'), 'install/manage', XCircle], 'no-permission': ['warn', t('st.noPerm'), 'troubleshooting/socket-permission', AlertTriangle], ok: ['ok', t('st.ok'), 'architecture/real', CheckCircle2] }[s.engine] as [string, string, string, ComponentType<any>];
  const I = eng[3];
  const grp = s.group.activeInProcess ? ['ok', t('hs.applied')] : s.group.member ? ['warn', t('hs.relogin')] : ['', t('hs.none')];
  return (
    <div className="hoststrip" role="status">
      <a className={'hs-engine ' + eng[0]} href={'#/' + eng[2]}><I size={15} aria-hidden="true" />{eng[1]}</a>
      {s.version && <a className="hs-item" href="#/install/manage"><small>{t('hs.engine')}</small><b>{s.version.Version}</b></a>}
      {s.apiVersion && <span className="hs-item"><small>{t('hs.api')}</small><b>{s.apiVersion}</b></span>}
      {s.compose && <span className="hs-item"><small>{t('hs.compose')}</small><b>{s.compose}</b></span>}
      {s.buildx && <span className="hs-item"><small>{t('hs.buildx')}</small><b>{s.buildx}</b></span>}
      {s.engine !== 'not-installed' && <a className={'hs-item' + (s.contextName !== 'default' ? ' warn' : '')} href="#/engine/context"><small>{t('hs.context')}</small><b>{s.contextName}</b></a>}
      {s.engine !== 'not-installed' && <span className={'hs-item ' + grp[0]}><small>{t('hs.group')}</small><b>{grp[1]}</b></span>}
      <button className="btn ghost sm icon" onClick={() => refreshStatus(true)} aria-label={t('hs.refresh')} title={t('hs.refresh')}><RefreshCw /></button>
    </div>
  );
}

function ThemeBtn() {
  const th = themeStore.use();
  const { t } = useT();
  const next = th === 'system' ? 'light' : th === 'light' ? 'dark' : 'system';
  const I = th === 'light' ? Sun : th === 'dark' ? Moon : Monitor;
  const label = `${t('c.theme')}: ${t(('th.' + th) as any)}`;
  return <button className="btn ghost icon" onClick={() => setTheme(next)} aria-label={label} title={label}><I /></button>;
}

function Toasts() {
  const ts = toastStore.use();
  const { t } = useT();
  return <div className="toasts" aria-live="polite">{ts.map((x) => { const I = x.kind === 'ok' ? CheckCircle2 : x.kind === 'err' ? XCircle : Info; return (
    <div key={x.id} className={'toast ' + x.kind} role={x.kind === 'err' ? 'alert' : undefined}><I aria-hidden="true" /><div>{x.text}{x.cmd && <code>$ {x.cmd.split('\n')[0]}</code>}</div>
      <button className="btn ghost sm icon" onClick={() => toastStore.set((all) => all.filter((y) => y.id !== x.id))} aria-label={t('c.close')}><X /></button></div>); })}</div>;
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
    const base = PAGES.map((p) => ({ label: t(('nav.' + p.id) as any), sub: t('pal.menu'), href: p.id }));
    const all = [...base, ...extra];
    const s = q.trim().toLowerCase();
    return (s ? all.filter((i) => (i.label + ' ' + i.sub).toLowerCase().includes(s)) : base).slice(0, 40);
  }, [q, extra, t]);
  if (!open) return null;
  const pick = (i: number) => { const it = items[i]; if (it) { go(it.href); paletteOpen.set(false); } };
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && paletteOpen.set(false)}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t('pal.label')}>
        <div className="pin"><Search aria-hidden="true" /><input autoFocus aria-label={t('pal.label')} placeholder={t('pal.placeholder')} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } else if (e.key === 'Enter') pick(sel); else if (e.key === 'Escape') paletteOpen.set(false); }} /></div>
        <ul>{items.map((it, i) => <li key={i} className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => pick(i)}><span className="ellipsis">{it.label}</span><small className="ellipsis" style={{ maxWidth: 280 }}>{it.sub}</small></li>)}
          {!items.length && <li className="muted">{t('pal.none')}</li>}</ul>
        <div className="pfoot"><span><ArrowUpDown size={12} /> {t('pal.move')}</span><span><CornerDownLeft size={12} /> {t('pal.open')}</span><span><kbd className="hn-kbd">Esc</kbd> {t('pal.close')}</span></div>
      </div>
    </div>
  );
}

/** "이 화면에서 배우기" side panel: learn modules + official references. */
function LearnPanel() {
  const ids = learnPanel.use();
  const { t } = useT();
  const [mods, setMods] = useState<any[]>([]);
  const [refs, setRefs] = useState<any[]>([]);
  useEffect(() => { if (ids) Promise.all([get('/content/learn'), get('/content/references')]).then(([l, r]) => { setMods(l.filter((m: any) => ids.includes(m.id))); setRefs(r.filter((x: any) => l.filter((m: any) => ids.includes(m.id)).flatMap((m: any) => m.refs ?? []).includes(x.id))); }); }, [ids]);
  if (!ids) return null;
  return (
    <aside className="drawer" aria-label={t('c.learnHere')}>
      <div className="dh"><BookOpen /><b style={{ flex: 1 }}>{t('c.learnHere')}</b><button className="btn ghost icon" onClick={() => learnPanel.set(null)} aria-label={t('c.close')}><X /></button></div>
      <div className="db">
        {mods.map((m) => <a key={m.id} className="card" style={{ padding: 14, display: 'block', color: 'inherit' }} href={'#/learn/' + m.id} onClick={() => learnPanel.set(null)}>
          <div className="row"><b>{L(m.title)}</b><span className="spacer" /><Badge>{m.level}</Badge></div><div className="small muted">{L(m.oneLiner)}</div></a>)}
        {refs.length > 0 && <><h3>{t('lp.refs')}</h3>{refs.map((r) => <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="small">{L(r.title)} ↗</a>)}</>}
        <Cmd cmd="docker --help" />
      </div>
    </aside>
  );
}
