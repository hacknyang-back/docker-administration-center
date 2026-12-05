import { useState } from 'react';
import { useApi, put } from '../lib/api';
import { setTheme, themeStore, toast } from '../lib/state';
import { setLang, useLang } from '../lib/i18n';
import { PageHead, Card, Field, KV, Badge, Cmd, Callout } from '../components/ui';

export default function SettingsPage() {
  const { data, reload } = useApi<any>('/settings');
  const { data: meta } = useApi<any>('/meta');
  const lang = useLang();
  const theme = themeStore.use();
  const [port, setPort] = useState<string>('');
  return (
    <div className="page">
      <PageHead title="설정" desc="화면, 연결, 권한 처리 방식." />
      <div className="grid g2">
        <Card title="화면">
          <div className="form-grid">
            <Field label="언어"><select className="input" value={lang} onChange={(e) => { setLang(e.target.value as any); put('/settings', { lang: e.target.value }); }}><option value="ko">한국어</option><option value="en">English</option></select></Field>
            <Field label="테마"><select className="input" value={theme} onChange={(e) => { setTheme(e.target.value as any); put('/settings', { theme: e.target.value }); }}><option value="system">시스템 설정 따름</option><option value="light">라이트</option><option value="dark">다크</option></select></Field>
          </div>
          <p className="small muted">애니메이션은 OS의 "동작 줄이기" 설정을 따릅니다 (prefers-reduced-motion).</p>
        </Card>
        <Card title="연결">
          <KV rows={[['주소', <code>127.0.0.1 (고정 — 외부 접속 불가)</code>], ['포트', <code>{data?.port}</code>], ['작업 폴더', <code>{data?.workspace}</code>], ['데이터', <code>{meta?.dataDir}</code>]]} />
          <div className="row mt"><input className="input mono" style={{ width: 120 }} placeholder={String(data?.port ?? 7480)} value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, ''))} />
            <button className="btn" disabled={!port || +port < 1024 || +port > 65535} onClick={async () => { await put('/settings', { port: +port }); toast('ok', `포트 ${port} 저장 — DAC를 다시 시작하면 적용됩니다`); reload(); }}>포트 변경</button></div>
          <p className="small muted">보안을 위해 DAC는 항상 127.0.0.1에만 열리고, 접속 토큰과 Origin 검사를 사용합니다.</p>
        </Card>
        <Card title="관리자 권한 처리" extra={<Badge kind={data?.helper === 'installed' ? 'ok' : 'info'}>{data?.helper === 'installed' ? 'Helper 설치됨' : '비밀번호 방식'}</Badge>}>
          {data?.helper === 'installed'
            ? <p className="small">고정된 작업만 허용하는 Helper가 sudoers에 등록되어 있어 비밀번호 없이 실행됩니다.</p>
            : <p className="small">설치·서비스 제어 같은 root 작업마다 sudo 비밀번호를 묻습니다. 비밀번호는 그 작업에만 쓰고 저장·기록하지 않습니다.</p>}
          <Callout kind="info" title="선택: 비밀번호 없이 쓰기">아래 명령은 DAC Helper(허용된 작업 목록만 실행)를 설치합니다. 되돌리려면 <code>--remove</code>.</Callout>
          <Cmd cmd={'cd ~/docker-admin-center\nsudo ./privileged/setup-helper.sh\n# 제거: sudo ./privileged/setup-helper.sh --remove'} />
        </Card>
        <Card title="DAC 실행 정보"><KV rows={[['버전', meta?.version], ['Node.js', meta?.node], ['설치 위치', <code>{meta?.root}</code>]]} /><Cmd cmd={'./run.sh            # 실행 (브라우저 자동 열기)\n./run.sh --port 7490\n./run.sh --no-browser'} /></Card>
      </div>
    </div>
  );
}
