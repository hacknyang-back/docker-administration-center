import { useApi } from '../lib/api';
import { tr, useT } from '../lib/i18n';
import { useStatus } from '../lib/state';
import { Card, KV, Logo } from '../components/ui';

export default function About() {
  useT();
  const { data: meta } = useApi<any>('/meta');
  const s = useStatus();
  return (
    <div className="page">
      <div className="card about-hero">
        <Logo className="about-logo" />
        <div><h1 style={{ margin: 0 }}>DAC <span className="muted" style={{ fontWeight: 500 }}>Docker Administration Center</span></h1>
          <p className="lead">{tr('실제 Docker Engine을 설치·관리·운영하고, 그 구조와 변화를 그대로 보여 주는 관리 센터', 'Install, manage and operate a real Docker Engine, and see its structure and changes as they happen')}</p>
          <p className="small muted">v{meta?.version} · HackNyang</p></div>
        <img src="/hacknyang-brand.jpg" alt="HackNyang" className="about-brand" />
      </div>
      <div className="grid g2 mt">
        <Card title="버전 정보"><KV rows={[['DAC', meta?.version], ['Docker Engine', s?.version?.Version ?? '미설치'], ['Engine API', s?.apiVersion ?? '—'], ['Compose', s?.compose ?? '—'], ['Buildx', s?.buildx ?? '—'], ['Node.js', meta?.node]]} /></Card>
        <Card title="만든 방식"><ul className="small">
          <li>모든 버튼은 실제 Docker CLI / Engine API 동작이며, 실행 명령을 함께 보여 줍니다.</li>
          <li>기술 설명과 링크는 Docker 공식 문서(docs.docker.com)를 기준으로 작성하고 <code>content/references.yaml</code>에서 관리합니다.</li>
          <li>로컬 전용(127.0.0.1) · 접속 토큰 · sudo 비밀번호 미저장. 검사 도구·결과·미검증 항목은 <a href="#/trust">보안 검증 현황</a>에 공개합니다.</li>
          <li>오픈소스 구성 요소: React, Fastify, CodeMirror, xterm.js, Lucide, Pretendard, JetBrains Mono.</li></ul></Card>
        <Card title="상표 안내"><p className="small">Docker 및 Docker 로고는 Docker, Inc.의 상표 또는 등록 상표입니다. DAC는 Docker, Inc.와 제휴하거나 보증받은 제품이 아닌 독립적인 교육용 도구입니다. DAC 로고(고양이 터미널)는 HackNyang 브랜드를 바탕으로 별도 제작되었으며 Docker 로고를 사용하지 않습니다.</p></Card>
        <Card title="HackNyang"><p className="small">DAC의 고양이 캐릭터는 실습을 안내하고, 성공을 축하하고, 오류가 나면 함께 원인을 찾아 줍니다. 🐾</p></Card>
      </div>
    </div>
  );
}
