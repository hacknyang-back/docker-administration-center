// Concept scenes: layers/CoW, build cache, multi-stage, networking, storage, compose, registry, firewall.
import type { Scene } from '../types.ts';

export const layers: Scene = {
  id: 'scene-layers', title: { ko: '이미지 레이어 · 쓰기 레이어 · Copy-on-Write', en: 'Layers, writable layer, CoW' }, w: 900, h: 340,
  nodes: [
    { id: 'L1', kind: 'layer', x: 60, y: 260, w: 340, h: 36, label: 'FROM debian:bookworm-slim', sub: '읽기 전용' },
    { id: 'L2', kind: 'layer', x: 60, y: 218, w: 340, h: 36, label: 'RUN apt-get install nginx', sub: '읽기 전용' },
    { id: 'L3', kind: 'layer', x: 60, y: 176, w: 340, h: 36, label: 'COPY index.html', sub: '읽기 전용' },
    { id: 'W1', kind: 'container', x: 60, y: 120, w: 160, h: 44, label: '컨테이너 A', sub: '쓰기 레이어', hidden: true },
    { id: 'W2', kind: 'container', x: 240, y: 120, w: 160, h: 44, label: '컨테이너 B', sub: '쓰기 레이어', hidden: true },
    { id: 'I2', kind: 'layer', x: 500, y: 260, w: 340, h: 36, label: 'FROM debian:bookworm-slim', sub: '같은 레이어 공유 (디스크 1번만)', hidden: true },
    { id: 'I2b', kind: 'layer', x: 500, y: 218, w: 340, h: 36, label: 'RUN apt-get install python3', hidden: true },
    { id: 'cow', kind: 'note', x: 60, y: 60, label: '', hidden: true },
  ],
  edges: [],
  steps: [
    { caption: { ko: '이미지는 Dockerfile 명령마다 쌓인 읽기 전용 레이어의 묶음입니다.', en: 'An image is a stack of read-only layers.' }, on: ['L1', 'L2', 'L3'], cmd: 'docker image history nginx' },
    { caption: { ko: '컨테이너를 만들면 맨 위에 얇은 쓰기 레이어가 하나 생깁니다. 이미지는 변하지 않습니다.', en: 'A container adds a thin writable layer.' }, show: ['W1'], on: ['W1'] },
    { caption: { ko: '같은 이미지로 컨테이너를 여러 개 만들어도 아래 레이어는 공유하고 쓰기 레이어만 따로 가집니다.', en: 'Many containers share the same image layers.' }, show: ['W2'], on: ['W1', 'W2', 'L1', 'L2', 'L3'] },
    { caption: { ko: 'Copy-on-Write: 컨테이너가 /etc/nginx/nginx.conf를 수정하면, 그 파일만 쓰기 레이어로 복사된 뒤 수정됩니다.', en: 'Copy-on-Write: a modified file is copied up first.' }, on: ['W1', 'L2'], mark: { W1: 'new' }, cmd: 'docker container diff A' },
    { caption: { ko: '다른 이미지도 같은 베이스 레이어를 쓰면 디스크에는 한 번만 저장됩니다.', en: 'Different images share identical base layers.' }, show: ['I2', 'I2b'], on: ['L1', 'I2'], mark: { I2: 'ok' } },
    { caption: { ko: '컨테이너를 지우면 쓰기 레이어도 사라집니다. 남겨야 할 데이터는 볼륨에!', en: 'Removing a container deletes its writable layer.' }, hide: ['W2'], on: ['W1'], mark: { W1: 'warn' } },
  ],
};

export const buildCache: Scene = {
  id: 'scene-build-cache', title: { ko: '빌드 캐시: 바뀐 줄부터 아래가 다시 실행', en: 'Build cache invalidation' }, w: 900, h: 330,
  params: [{ id: 'change', label: { ko: '무엇을 바꿨나', en: 'Change' }, options: [{ v: 'none', label: { ko: '아무것도', en: 'Nothing' } }, { v: 'src', label: { ko: '소스 코드', en: 'Source' } }, { v: 'deps', label: { ko: 'requirements.txt', en: 'Deps' } }] }],
  nodes: [
    { id: 'a', kind: 'layer', x: 60, y: 30, w: 460, h: 40, label: 'FROM python:3.12-slim' },
    { id: 'b', kind: 'layer', x: 60, y: 80, w: 460, h: 40, label: 'WORKDIR /app' },
    { id: 'c', kind: 'layer', x: 60, y: 130, w: 460, h: 40, label: 'COPY requirements.txt .' },
    { id: 'd', kind: 'layer', x: 60, y: 180, w: 460, h: 40, label: 'RUN pip install -r requirements.txt', sub: '느림 (30초+)' },
    { id: 'e', kind: 'layer', x: 60, y: 230, w: 460, h: 40, label: 'COPY . .' },
    { id: 'f', kind: 'layer', x: 60, y: 280, w: 460, h: 40, label: 'CMD ["python","app.py"]' },
    { id: 'tip', kind: 'note', x: 560, y: 140, label: '의존성 설치를 소스 복사보다 먼저 두면 소스만 바뀔 때 pip install을 재사용합니다.' },
  ],
  edges: [],
  steps: [
    { caption: { ko: 'BuildKit은 각 단계의 입력(명령, 복사한 파일 내용)이 같으면 이전 결과를 재사용합니다(CACHED).', en: 'Same inputs → CACHED.' }, on: ['a', 'b', 'c', 'd', 'e', 'f'] },
    { when: { change: 'none' }, caption: { ko: '아무것도 안 바꾸면 모든 단계가 CACHED. 빌드가 1초 안에 끝납니다.', en: 'Nothing changed: everything CACHED.' }, mark: { a: 'ok', b: 'ok', c: 'ok', d: 'ok', e: 'ok', f: 'ok' } },
    { when: { change: 'src' }, caption: { ko: '소스만 바꾸면 COPY . . 부터 다시 실행. pip install은 CACHED라 빠릅니다.', en: 'Source change: only from COPY . . down.' }, on: ['e', 'f'], mark: { a: 'ok', b: 'ok', c: 'ok', d: 'ok', e: 'err', f: 'err' } },
    { when: { change: 'deps' }, caption: { ko: 'requirements.txt를 바꾸면 그 COPY부터 아래 전부가 무효화되어 pip install을 다시 합니다.', en: 'Deps change: invalidates from COPY requirements down.' }, on: ['c', 'd', 'e', 'f'], mark: { a: 'ok', b: 'ok', c: 'err', d: 'err', e: 'err', f: 'err' } },
    { caption: { ko: 'RUN --mount=type=cache,target=/root/.cache/pip 를 쓰면 무효화되어도 다운로드 캐시는 재사용합니다.', en: 'Cache mounts keep package caches across rebuilds.' }, on: ['d', 'tip'] },
  ],
};

export const multiStage: Scene = {
  id: 'scene-multistage', title: { ko: 'Multi-stage Build: 결과물만 옮겨 담기', en: 'Multi-stage build' }, w: 900, h: 300,
  nodes: [
    { id: 'b', kind: 'zone', x: 30, y: 20, w: 380, h: 250, label: 'FROM node:22 AS build', sub: '컴파일러 · devDependencies · 소스' },
    { id: 'b1', kind: 'layer', x: 50, y: 70, w: 340, h: 36, label: 'npm ci (devDependencies 포함)' },
    { id: 'b2', kind: 'layer', x: 50, y: 116, w: 340, h: 36, label: 'npm run build → /app/dist' },
    { id: 'b3', kind: 'note', x: 50, y: 170, label: '이 단계 전체 ≈ 1.1 GB' },
    { id: 'r', kind: 'zone', x: 480, y: 20, w: 390, h: 250, label: 'FROM nginx:alpine (최종)', sub: '실행에 필요한 것만' },
    { id: 'r1', kind: 'layer', x: 500, y: 116, w: 350, h: 36, label: 'COPY --from=build /app/dist /usr/share/nginx/html', hidden: true },
    { id: 'r2', kind: 'note', x: 500, y: 170, label: '최종 이미지 ≈ 50 MB', hidden: true },
  ],
  edges: [{ id: 'cp', from: 'b2', to: 'r1', label: 'COPY --from=build' }],
  steps: [
    { caption: { ko: '빌드 단계에는 컴파일 도구와 개발용 패키지가 모두 필요합니다.', en: 'The build stage has all the tools.' }, on: ['b', 'b1', 'b2', 'b3'] },
    { caption: { ko: '최종 단계는 깨끗한 작은 베이스 이미지에서 시작합니다.', en: 'The final stage starts from a small base.' }, on: ['r'] },
    { caption: { ko: 'COPY --from=build 로 빌드 결과물만 가져옵니다.', en: 'Copy only the artifacts.' }, on: ['b2', 'r1'], flow: ['cp'], show: ['r1'] },
    { caption: { ko: '최종 이미지에는 마지막 FROM 이후 레이어만 남습니다. 크기와 공격 표면이 크게 줄어듭니다.', en: 'Only final-stage layers ship.' }, on: ['r', 'r1', 'r2'], show: ['r2'], mark: { r1: 'ok' } },
  ],
};

export const portPublishing: Scene = {
  id: 'scene-port-publishing', title: { ko: '포트 게시: 호스트 포트 → NAT → 컨테이너', en: 'Port publishing' }, w: 900, h: 340,
  params: [{ id: 'bind', label: { ko: '게시 방식', en: 'Publish' }, options: [{ v: 'local', label: { ko: '-p 127.0.0.1:8080:80', en: '-p 127.0.0.1:8080:80' } }, { v: 'all', label: { ko: '-p 8080:80', en: '-p 8080:80' } }, { v: 'expose', label: { ko: 'EXPOSE만', en: 'EXPOSE only' } }] }],
  nodes: [
    { id: 'browser', kind: 'user', x: 20, y: 40, w: 160, h: 50, label: '내 브라우저', sub: 'http://127.0.0.1:8080' },
    { id: 'other', kind: 'user', x: 20, y: 250, w: 160, h: 50, label: '같은 네트워크의 PC', sub: 'http://VM-IP:8080' },
    { id: 'z', kind: 'zone', x: 220, y: 10, w: 660, h: 320, label: 'Docker Host' },
    { id: 'hostport', kind: 'host', x: 250, y: 130, w: 150, h: 54, label: 'host :8080', sub: '127.0.0.1 / 0.0.0.0' },
    { id: 'nat', kind: 'firewall', x: 440, y: 130, w: 140, h: 54, label: 'iptables NAT', sub: 'DNAT → 172.17.0.2:80' },
    { id: 'docker0', kind: 'network', x: 440, y: 230, w: 140, h: 44, label: 'docker0 bridge' },
    { id: 'ctr', kind: 'container', x: 640, y: 120, w: 210, h: 74, label: 'dac-web (nginx)', sub: 'eth0 172.17.0.2 · :80' },
  ],
  edges: [{ id: 'b1', from: 'browser', to: 'hostport' }, { id: 'o1', from: 'other', to: 'hostport' }, { id: 'n', from: 'hostport', to: 'nat' }, { id: 'n2', from: 'nat', to: 'docker0' }, { id: 'n3', from: 'docker0', to: 'ctr', label: 'veth' }],
  steps: [
    { caption: { ko: '컨테이너는 자기 네트워크 namespace 안에서 80번 포트를 엽니다. 밖에서는 아직 못 들어옵니다.', en: 'nginx listens on :80 inside its own network namespace.' }, on: ['ctr'] },
    { when: { bind: 'expose' }, caption: { ko: 'Dockerfile의 EXPOSE 80은 문서일 뿐 포트를 열지 않습니다. 브라우저 접속 실패!', en: 'EXPOSE is documentation only — no access.' }, on: ['browser', 'ctr'], mark: { browser: 'err' } },
    { when: { bind: 'local' }, caption: { ko: '-p 127.0.0.1:8080:80 은 이 VM 안에서만 접속 가능합니다(가장 안전한 실습 기본값).', en: 'Bound to localhost only.' }, on: ['browser', 'hostport', 'nat', 'docker0', 'ctr'], flow: ['b1', 'n', 'n2', 'n3'], mark: { browser: 'ok' } },
    { when: { bind: 'local' }, caption: { ko: '다른 PC에서는 접속할 수 없습니다.', en: 'Other hosts cannot reach it.' }, on: ['other', 'hostport'], mark: { other: 'err' } },
    { when: { bind: 'all' }, caption: { ko: '-p 8080:80 은 모든 인터페이스(0.0.0.0)에 게시됩니다. Docker가 NAT 규칙을 직접 넣습니다.', en: 'Published on all interfaces via NAT.' }, on: ['browser', 'hostport', 'nat', 'docker0', 'ctr'], flow: ['b1', 'n', 'n2', 'n3'], mark: { browser: 'ok' } },
    { when: { bind: 'all' }, caption: { ko: '주의: 이 규칙은 ufw보다 먼저 처리되어 ufw로 막아도 외부에서 접속됩니다(DOCKER-USER 체인 사용).', en: 'These rules bypass ufw — use DOCKER-USER.' }, on: ['other', 'hostport', 'nat', 'ctr'], flow: ['o1', 'n', 'n2', 'n3'], mark: { other: 'warn' } },
  ],
};

export const bridgeDns: Scene = {
  id: 'scene-bridge-dns', title: { ko: '컨테이너 간 통신과 이름 기반 DNS', en: 'Container DNS' }, w: 900, h: 320,
  params: [{ id: 'net', label: { ko: '네트워크', en: 'Network' }, options: [{ v: 'user', label: { ko: '사용자 정의 bridge (dac-net)', en: 'User-defined bridge' } }, { v: 'default', label: { ko: '기본 bridge', en: 'Default bridge' } }] }],
  nodes: [
    { id: 'br', kind: 'network', x: 300, y: 230, w: 300, h: 50, label: 'bridge', sub: 'dac-net 172.18.0.0/16' },
    { id: 'web', kind: 'web', x: 80, y: 60, w: 200, h: 64, label: 'web', sub: '172.18.0.2' },
    { id: 'api', kind: 'app', x: 620, y: 60, w: 200, h: 64, label: 'api', sub: '172.18.0.3' },
    { id: 'dns', kind: 'daemon', x: 350, y: 70, w: 200, h: 54, label: '내장 DNS', sub: '127.0.0.11' },
  ],
  edges: [{ id: 'w', from: 'web', to: 'br', label: 'veth' }, { id: 'a', from: 'api', to: 'br', label: 'veth' }, { id: 'q', from: 'web', to: 'dns', label: 'api?' }, { id: 'r', from: 'dns', to: 'api', label: '172.18.0.3' }],
  steps: [
    { caption: { ko: '같은 bridge에 연결된 컨테이너는 veth 쌍으로 하나의 가상 스위치에 꽂혀 있습니다.', en: 'Containers plug into a virtual switch via veth pairs.' }, on: ['web', 'api', 'br'], flow: ['w', 'a'] },
    { when: { net: 'user' }, caption: { ko: '사용자 정의 네트워크에서는 Docker 내장 DNS(127.0.0.11)가 컨테이너 이름을 IP로 바꿔 줍니다.', en: 'Embedded DNS resolves names on user-defined networks.' }, on: ['web', 'dns', 'api'], flow: ['q', 'r'], mark: { api: 'ok' }, cmd: 'docker exec web ping api' },
    { when: { net: 'default' }, caption: { ko: '기본 bridge에는 이름 기반 DNS가 없습니다. ping api → "bad address". IP로만 통신됩니다.', en: 'The default bridge has no name resolution.' }, on: ['web', 'dns'], flow: ['q'], mark: { dns: 'err' }, cmd: 'ping: bad address \'api\'' },
    { caption: { ko: '그래서 Compose는 프로젝트마다 사용자 정의 네트워크를 만들고, 서비스 이름이 곧 DNS 이름이 됩니다.', en: 'Compose creates a user-defined network; service names become DNS names.' }, on: ['br', 'dns'] },
  ],
};

export const volumes: Scene = {
  id: 'scene-volumes', title: { ko: '컨테이너를 지워도 데이터가 남을까?', en: 'Does data survive removal?' }, w: 900, h: 320,
  params: [{ id: 'store', label: { ko: '저장 위치', en: 'Storage' }, options: [{ v: 'layer', label: { ko: '컨테이너 안(쓰기 레이어)', en: 'Writable layer' } }, { v: 'volume', label: { ko: 'Named Volume', en: 'Named volume' } }, { v: 'bind', label: { ko: 'Bind Mount', en: 'Bind mount' } }] }],
  nodes: [
    { id: 'c1', kind: 'container', x: 60, y: 40, w: 220, h: 60, label: 'db (1번째)', sub: '/var/lib/data 에 기록' },
    { id: 'c2', kind: 'container', x: 600, y: 40, w: 220, h: 60, label: 'db (새로 만든 것)', hidden: true },
    { id: 'wl', kind: 'layer', x: 60, y: 130, w: 220, h: 40, label: '쓰기 레이어', sub: 'data.txt' },
    { id: 'vol', kind: 'volume', x: 330, y: 220, w: 240, h: 60, label: 'volume: dac-data', sub: '/var/lib/docker/volumes/…' },
    { id: 'bind', kind: 'host', x: 330, y: 220, w: 240, h: 60, label: '호스트 폴더', sub: '~/dac-workspace/data', hidden: true },
  ],
  edges: [{ id: 'm1', from: 'c1', to: 'vol', label: 'mount' }, { id: 'm2', from: 'c2', to: 'vol', label: 'mount' }, { id: 'b1', from: 'c1', to: 'bind', label: 'bind' }, { id: 'b2', from: 'c2', to: 'bind', label: 'bind' }],
  steps: [
    { when: { store: 'layer' }, caption: { ko: '볼륨 없이 컨테이너 안에 데이터를 쓰면 쓰기 레이어에 저장됩니다.', en: 'Data goes to the writable layer.' }, on: ['c1', 'wl'], hide: ['vol', 'm1', 'm2'] },
    { when: { store: 'layer' }, caption: { ko: 'docker rm 하면 쓰기 레이어와 함께 데이터도 사라집니다.', en: 'docker rm deletes it.' }, hide: ['c1', 'wl'], on: [], mark: { c1: 'err' }, cmd: 'docker rm -f db' },
    { when: { store: 'layer' }, caption: { ko: '새 컨테이너에는 데이터가 없습니다.', en: 'The new container is empty.' }, show: ['c2'], on: ['c2'], mark: { c2: 'err' } },
    { when: { store: 'volume' }, caption: { ko: 'Named Volume을 연결하면 데이터는 Docker가 관리하는 볼륨에 저장됩니다.', en: 'Data goes to a named volume.' }, on: ['c1', 'vol'], flow: ['m1'], hide: ['wl'], cmd: 'docker run -v dac-data:/var/lib/data …' },
    { when: { store: 'volume' }, caption: { ko: '컨테이너를 지워도 볼륨은 남습니다.', en: 'The volume survives.' }, hide: ['c1'], on: ['vol'], mark: { vol: 'ok' } },
    { when: { store: 'volume' }, caption: { ko: '같은 볼륨을 새 컨테이너에 연결하면 데이터가 그대로 있습니다!', en: 'Reattach: data is back.' }, show: ['c2'], on: ['c2', 'vol'], flow: ['m2'], mark: { c2: 'ok' } },
    { when: { store: 'bind' }, caption: { ko: 'Bind Mount는 호스트의 실제 폴더를 그대로 연결합니다. 호스트에서 고치면 즉시 반영됩니다.', en: 'A bind mount maps a host folder.' }, show: ['bind'], hide: ['vol', 'wl'], on: ['c1', 'bind'], flow: ['b1'], cmd: '-v ~/dac-workspace/data:/var/lib/data' },
    { when: { store: 'bind' }, caption: { ko: '컨테이너를 지워도 호스트 폴더는 그대로입니다. 대신 경로·권한(UID)은 직접 관리해야 합니다.', en: 'Host folder stays; you manage paths and UIDs.' }, hide: ['c1'], show: ['c2'], on: ['c2', 'bind'], flow: ['b2'], mark: { bind: 'ok' } },
  ],
};

export const composeUp: Scene = {
  id: 'scene-compose-up', title: { ko: 'docker compose up: 의존 순서와 healthy 대기', en: 'Compose up order' }, w: 900, h: 330,
  nodes: [
    { id: 'yaml', kind: 'file', x: 20, y: 120, w: 160, h: 80, label: 'compose.yaml', sub: 'web · api · db' },
    { id: 'net1', kind: 'network', x: 230, y: 20, w: 200, h: 40, label: 'front 네트워크', hidden: true },
    { id: 'net2', kind: 'network', x: 230, y: 270, w: 200, h: 40, label: 'back 네트워크', hidden: true },
    { id: 'vol', kind: 'volume', x: 700, y: 270, w: 180, h: 40, label: 'db-data 볼륨', hidden: true },
    { id: 'db', kind: 'db', x: 700, y: 140, w: 180, h: 60, label: 'db (postgres)', sub: 'healthcheck: pg_isready', hidden: true },
    { id: 'api', kind: 'app', x: 470, y: 140, w: 180, h: 60, label: 'api', sub: 'depends_on: db healthy', hidden: true },
    { id: 'web', kind: 'web', x: 240, y: 140, w: 180, h: 60, label: 'web (nginx)', sub: 'ports 8080:80', hidden: true },
  ],
  edges: [{ id: 'y', from: 'yaml', to: 'web', dashed: true }, { id: 'wa', from: 'web', to: 'api', label: 'http://api' }, { id: 'ad', from: 'api', to: 'db', label: 'db:5432' }, { id: 'dv', from: 'db', to: 'vol' }],
  steps: [
    { caption: { ko: 'Compose가 YAML을 읽어 최종 모델을 만듭니다(보간 · 병합 · include 적용 = docker compose config).', en: 'Compose builds the final model.' }, on: ['yaml'], cmd: 'docker compose config' },
    { caption: { ko: '먼저 네트워크와 볼륨을 만듭니다. 이름 앞에 프로젝트 이름이 붙습니다.', en: 'Networks and volumes first.' }, show: ['net1', 'net2', 'vol'], on: ['net1', 'net2', 'vol'] },
    { caption: { ko: 'db를 먼저 시작하고 healthcheck가 healthy가 될 때까지 기다립니다.', en: 'Start db and wait for healthy.' }, show: ['db'], on: ['db', 'vol'], flow: ['dv'], mark: { db: 'warn' } },
    { caption: { ko: 'db가 healthy → api 시작 (condition: service_healthy).', en: 'db healthy → start api.' }, show: ['api'], on: ['db', 'api'], flow: ['ad'], mark: { db: 'ok' } },
    { caption: { ko: '마지막으로 web 시작. 서비스 이름(api, db)이 DNS 이름이라 바로 서로 찾아갑니다.', en: 'Finally web; service names are DNS names.' }, show: ['web'], on: ['web', 'api', 'db'], flow: ['wa', 'ad'], mark: { web: 'ok', api: 'ok' } },
    { caption: { ko: '설정을 바꾸고 다시 up하면 설정 해시가 달라진 서비스만 재생성됩니다.', en: 'Re-running up recreates only changed services.' }, on: ['api'], mark: { api: 'new' }, cmd: 'docker compose up -d' },
  ],
};

export const registryFlow: Scene = {
  id: 'scene-registry', title: { ko: '빌드 → 태그 → Push → Pull → 배포', en: 'Build, tag, push, pull' }, w: 900, h: 300,
  nodes: [
    { id: 'src', kind: 'file', x: 20, y: 120, w: 130, h: 54, label: 'Dockerfile', sub: '+ 소스' },
    { id: 'img', kind: 'image', x: 190, y: 120, w: 150, h: 54, label: 'dac-app:1.0', sub: '로컬 이미지' },
    { id: 'tag', kind: 'image', x: 380, y: 120, w: 190, h: 54, label: 'localhost:5000/dac-app:1.0', sub: '태그 = 새 이름' },
    { id: 'reg', kind: 'registry', x: 610, y: 30, w: 160, h: 60, label: 'Registry :5000', sub: 'registry:2' },
    { id: 'env2', kind: 'zone', x: 600, y: 140, w: 280, h: 140, label: '다른 서버' },
    { id: 'run2', kind: 'container', x: 630, y: 190, w: 220, h: 54, label: 'dac-app 컨테이너', hidden: true },
  ],
  edges: [{ id: 'b', from: 'src', to: 'img', label: 'build' }, { id: 't', from: 'img', to: 'tag', label: 'tag' }, { id: 'p', from: 'tag', to: 'reg', label: 'push' }, { id: 'pl', from: 'reg', to: 'run2', label: 'pull + run' }],
  steps: [
    { caption: { ko: 'Dockerfile로 이미지를 빌드합니다.', en: 'Build an image.' }, on: ['src', 'img'], flow: ['b'], cmd: 'docker build -t dac-app:1.0 .' },
    { caption: { ko: '태그는 같은 이미지(ID)에 붙이는 새 이름입니다. 이름 앞부분이 Push할 레지스트리 주소입니다.', en: 'Tag = new name; the prefix is the registry.' }, on: ['img', 'tag'], flow: ['t'], cmd: 'docker tag dac-app:1.0 localhost:5000/dac-app:1.0' },
    { caption: { ko: 'Push: 레지스트리에 없는 레이어만 업로드합니다.', en: 'Push uploads missing layers only.' }, on: ['tag', 'reg'], flow: ['p'], cmd: 'docker push localhost:5000/dac-app:1.0' },
    { caption: { ko: '다른 서버에서 Pull 후 실행. 어디서나 같은 이미지가 돌아갑니다.', en: 'Pull and run anywhere.' }, show: ['run2'], on: ['reg', 'run2'], flow: ['pl'], mark: { run2: 'ok' } },
    { caption: { ko: '태그는 다시 다른 이미지를 가리킬 수 있습니다. 정확히 고정하려면 @sha256:… 다이제스트를 쓰세요.', en: 'Tags move; digests pin.' }, on: ['tag', 'reg'] },
  ],
};

export const firewall: Scene = {
  id: 'scene-firewall', title: { ko: 'ufw로 막았는데 왜 접속될까?', en: 'Why ufw does not block Docker ports' }, w: 900, h: 280,
  nodes: [
    { id: 'pkt', kind: 'user', x: 20, y: 110, w: 140, h: 54, label: '외부 요청', sub: ':8080' },
    { id: 'pre', kind: 'firewall', x: 200, y: 110, w: 170, h: 54, label: 'nat PREROUTING', sub: 'DOCKER 체인 → DNAT' },
    { id: 'fwd', kind: 'firewall', x: 410, y: 40, w: 170, h: 54, label: 'FORWARD', sub: 'DOCKER-USER 먼저' },
    { id: 'inp', kind: 'firewall', x: 410, y: 180, w: 170, h: 54, label: 'INPUT', sub: 'ufw 규칙은 여기' },
    { id: 'ctr', kind: 'container', x: 650, y: 40, w: 200, h: 54, label: '컨테이너 :80' },
  ],
  edges: [{ id: 'a', from: 'pkt', to: 'pre' }, { id: 'b', from: 'pre', to: 'fwd', label: '목적지=컨테이너' }, { id: 'c', from: 'fwd', to: 'ctr' }, { id: 'd', from: 'pre', to: 'inp', dashed: true, label: '호스트 대상만' }],
  steps: [
    { caption: { ko: '패킷이 들어오면 nat 테이블에서 Docker 규칙이 목적지를 컨테이너 IP로 바꿉니다(DNAT).', en: 'Docker DNATs the packet first.' }, on: ['pkt', 'pre'], flow: ['a'] },
    { caption: { ko: '목적지가 컨테이너이므로 INPUT(ufw)이 아니라 FORWARD로 갑니다. 그래서 ufw 규칙을 지나치지 않습니다.', en: 'It goes through FORWARD, not INPUT (ufw).' }, on: ['pre', 'fwd', 'ctr', 'inp'], flow: ['b', 'c'], mark: { inp: 'warn' } },
    { caption: { ko: '사용자 제한 규칙은 DOCKER-USER 체인에 넣거나, 포트를 127.0.0.1에만 게시하세요.', en: 'Use DOCKER-USER or bind to 127.0.0.1.' }, on: ['fwd'], mark: { fwd: 'ok' }, cmd: 'iptables -I DOCKER-USER …' },
  ],
};
