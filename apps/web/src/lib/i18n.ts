// Key-based UI messages (ko default, en). Content files carry their own ko/en fields.
import { useSyncExternalStore } from 'react';

const ko = {
  'grp.start': '시작', 'grp.understand': '이해', 'grp.operate': '운영', 'grp.develop': '개발', 'grp.observe': '관측', 'grp.manage': '관리', 'grp.learn': '학습', 'grp.etc': '기타',
  'nav.dashboard': '대시보드', 'nav.install': '설치 센터', 'nav.easy': 'Easy Center', 'nav.architecture': '아키텍처', 'nav.containers': '컨테이너', 'nav.images': '이미지', 'nav.networks': '네트워크', 'nav.volumes': '볼륨', 'nav.registry': '레지스트리',
  'nav.dockerfile': 'Dockerfile Studio', 'nav.build': 'Build Center', 'nav.compose': 'Compose Studio', 'nav.templates': '프로젝트 템플릿', 'nav.terminal': '터미널 & 로그', 'nav.monitoring': '모니터링', 'nav.troubleshooting': '트러블슈팅',
  'nav.engine': 'Engine & Security', 'nav.learn': 'Learning Center', 'nav.history': '작업 기록', 'nav.settings': '설정', 'nav.about': '정보',
  'st.notInstalled': 'Docker 미설치', 'st.stopped': 'Daemon 중지', 'st.noPerm': 'socket 권한 없음', 'st.ok': 'Engine 실행 중',
  'c.run': '실행', 'c.cancel': '취소', 'c.confirm': '확인', 'c.close': '닫기', 'c.copy': '복사', 'c.copied': '복사됨', 'c.refresh': '새로 고침', 'c.create': '생성', 'c.delete': '삭제', 'c.save': '저장', 'c.search': '검색', 'c.learnHere': '이 화면에서 배우기',
  'c.concept': '개념도', 'c.real': '실제 환경', 'c.cmd': '실행 명령', 'c.next': '다음', 'c.prev': '이전', 'c.play': '재생', 'c.pause': '일시정지', 'c.loading': '불러오는 중…', 'c.none': '항목 없음', 'c.details': '상세', 'c.verify': '검증',
  'needDocker.title': 'Docker 설치가 필요합니다', 'needDocker.body': '이 메뉴는 실제 Docker Engine이 필요합니다. 학습 콘텐츠와 개념 애니메이션은 지금도 볼 수 있어요.', 'needDocker.go': '설치 센터로 이동',
  'noPerm.title': 'Docker socket 접근 권한이 없습니다', 'noPerm.body': 'docker 그룹에 추가되었지만 현재 DAC 프로세스에는 아직 적용되지 않았습니다.',
  'stopped.title': 'Docker Daemon이 실행 중이 아닙니다',
};
type Key = keyof typeof ko;
const en: Record<Key, string> = {
  'grp.start': 'Start', 'grp.understand': 'Understand', 'grp.operate': 'Operate', 'grp.develop': 'Develop', 'grp.observe': 'Observe', 'grp.manage': 'Manage', 'grp.learn': 'Learn', 'grp.etc': 'More',
  'nav.dashboard': 'Dashboard', 'nav.install': 'Installation Center', 'nav.easy': 'Easy Center', 'nav.architecture': 'Architecture', 'nav.containers': 'Containers', 'nav.images': 'Images', 'nav.networks': 'Networks', 'nav.volumes': 'Volumes', 'nav.registry': 'Registry',
  'nav.dockerfile': 'Dockerfile Studio', 'nav.build': 'Build Center', 'nav.compose': 'Compose Studio', 'nav.templates': 'Project Templates', 'nav.terminal': 'Terminal & Logs', 'nav.monitoring': 'Monitoring', 'nav.troubleshooting': 'Troubleshooting',
  'nav.engine': 'Engine & Security', 'nav.learn': 'Learning Center', 'nav.history': 'History', 'nav.settings': 'Settings', 'nav.about': 'About',
  'st.notInstalled': 'Docker not installed', 'st.stopped': 'Daemon stopped', 'st.noPerm': 'No socket permission', 'st.ok': 'Engine running',
  'c.run': 'Run', 'c.cancel': 'Cancel', 'c.confirm': 'Confirm', 'c.close': 'Close', 'c.copy': 'Copy', 'c.copied': 'Copied', 'c.refresh': 'Refresh', 'c.create': 'Create', 'c.delete': 'Delete', 'c.save': 'Save', 'c.search': 'Search', 'c.learnHere': 'Learn on this screen',
  'c.concept': 'Concept', 'c.real': 'Live', 'c.cmd': 'Command', 'c.next': 'Next', 'c.prev': 'Prev', 'c.play': 'Play', 'c.pause': 'Pause', 'c.loading': 'Loading…', 'c.none': 'Nothing here', 'c.details': 'Details', 'c.verify': 'Verify',
  'needDocker.title': 'Docker is not installed', 'needDocker.body': 'This screen needs a real Docker Engine. Learning content and concept animations still work.', 'needDocker.go': 'Open Installation Center',
  'noPerm.title': 'No permission on the Docker socket', 'noPerm.body': 'You were added to the docker group, but this DAC process does not have it yet.',
  'stopped.title': 'The Docker daemon is not running',
};

let lang: 'ko' | 'en' = (localStorage.getItem('dac.lang') as 'ko' | 'en') || 'ko';
const subs = new Set<() => void>();
export function setLang(l: 'ko' | 'en') { lang = l; localStorage.setItem('dac.lang', l); document.documentElement.lang = l; subs.forEach((f) => f()); }
export const getLang = () => lang;
export function useLang() { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang); }
export function t(k: Key) { return (lang === 'en' ? en : ko)[k] ?? k; }
/** Pick a localized field from content objects like { ko, en }. */
export const L = (v: any) => (v && typeof v === 'object' ? v[lang] ?? v.ko ?? '' : v ?? '');
export function useT() { useLang(); return { t, L, lang }; }
