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
    { caption: { ko: '이미지는 읽기 전용 레이어의 묶음입니다. FROM은 베이스 이미지의 레이어를 가져오고, 파일시스템을 바꾸는 명령이 레이어를 하나씩 더합니다(주로 RUN·COPY·ADD, 없는 디렉터리를 만드는 WORKDIR 등). CMD·ENV 같은 명령은 레이어 없이 설정(config)만 바꿉니다.', en: 'An image is a stack of read-only layers: FROM brings the base layers, each instruction that changes the filesystem adds one (mostly RUN/COPY/ADD, also WORKDIR when it creates the directory), CMD/ENV only change the config.' }, on: ['L1', 'L2', 'L3'], cmd: 'docker image history nginx' },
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
    { id: 'd', kind: 'layer', x: 60, y: 180, w: 460, h: 40, label: 'RUN pip install -r requirements.txt', sub: '오래 걸림 (패키지 다운로드)' },
    { id: 'e', kind: 'layer', x: 60, y: 230, w: 460, h: 40, label: 'COPY . .' },
    { id: 'f', kind: 'file', x: 60, y: 280, w: 460, h: 40, label: 'CMD ["python","app.py"]', sub: '설정(config)만 기록 · 실행 단계 아님' },
    { id: 'tip', kind: 'note', x: 560, y: 132, label: '의존성 설치를 소스 복사보다 먼저 두면' },
    { id: 'tip2', kind: 'note', x: 560, y: 150, label: '소스만 바뀔 때 pip install을 재사용합니다.' },
  ],
  edges: [],
  steps: [
    { caption: { ko: 'BuildKit은 각 단계의 입력(명령, COPY로 넣는 파일 내용)이 같으면 이전 결과를 재사용합니다(CACHED).', en: 'Same inputs → CACHED.' }, on: ['a', 'b', 'c', 'd', 'e', 'f'] },
    { when: { change: 'none' }, caption: { ko: '아무것도 안 바꾸면 실행 단계가 모두 CACHED입니다.', en: 'Nothing changed: every step is CACHED.' }, mark: { a: 'ok', b: 'ok', c: 'ok', d: 'ok', e: 'ok' } },
    { when: { change: 'src' }, caption: { ko: '소스만 바꾸면 COPY . . 부터 다시 실행합니다. pip install은 CACHED라 빠릅니다. CMD는 실행되지 않고 새 이미지의 설정에 다시 기록될 뿐입니다.', en: 'Source change: only from COPY . . down; CMD is just written into the new config.' }, on: ['e', 'f'], mark: { a: 'ok', b: 'ok', c: 'ok', d: 'ok', e: 'err' } },
    { when: { change: 'deps' }, caption: { ko: 'requirements.txt를 바꾸면 그 COPY부터 아래 전부가 무효화되어 pip install을 다시 합니다.', en: 'Deps change: invalidates from COPY requirements down.' }, on: ['c', 'd', 'e', 'f'], mark: { a: 'ok', b: 'ok', c: 'err', d: 'err', e: 'err' } },
    { caption: { ko: 'RUN --mount=type=cache,target=/root/.cache/pip 를 쓰면 무효화되어도 다운로드 캐시는 재사용합니다.', en: 'Cache mounts keep package caches across rebuilds.' }, on: ['d', 'tip', 'tip2'] },
  ],
};

export const multiStage: Scene = {
  id: 'scene-multistage', title: { ko: 'Multi-stage Build: 결과물만 옮겨 담기', en: 'Multi-stage build' }, w: 900, h: 300,
  nodes: [
    { id: 'b', kind: 'zone', x: 30, y: 20, w: 380, h: 250, label: 'FROM node:22 AS build', sub: '컴파일러 · devDependencies · 소스' },
    { id: 'b1', kind: 'layer', x: 50, y: 70, w: 340, h: 36, label: 'npm ci (devDependencies 포함)' },
    { id: 'b2', kind: 'layer', x: 50, y: 116, w: 340, h: 36, label: 'npm run build → /app/dist' },
    { id: 'b3', kind: 'note', x: 50, y: 170, label: '빌드 도구 · devDependencies 포함 → 큼' },
    { id: 'r', kind: 'zone', x: 480, y: 20, w: 390, h: 250, label: 'FROM nginx:alpine (최종)', sub: '실행에 필요한 것만' },
    { id: 'r1', kind: 'layer', x: 500, y: 116, w: 350, h: 36, label: 'COPY --from=build /app/dist /usr/share/nginx/html', hidden: true },
    { id: 'r2', kind: 'note', x: 500, y: 170, label: '실행에 필요한 파일만 → 작음 (docker image ls로 비교)', hidden: true },
  ],
  edges: [{ id: 'cp', from: 'b2', to: 'r1', label: '결과물만' }],
  steps: [
    { caption: { ko: '빌드 단계에는 컴파일 도구와 개발용 패키지가 모두 필요합니다.', en: 'The build stage has all the tools.' }, on: ['b', 'b1', 'b2', 'b3'] },
    { caption: { ko: '최종 단계는 깨끗한 작은 베이스 이미지에서 시작합니다.', en: 'The final stage starts from a small base.' }, on: ['r'] },
    { caption: { ko: 'COPY --from=build 로 빌드 결과물만 가져옵니다.', en: 'Copy only the artifacts.' }, on: ['b2', 'r1'], flow: ['cp'], show: ['r1'] },
    { caption: { ko: '최종 이미지에는 마지막 단계(nginx:alpine 레이어 + 복사한 결과물)만 남고, build 단계의 레이어는 들어가지 않습니다. 크기와 공격 표면이 줄어듭니다.', en: 'Only the final stage ships: its base layers plus the copied artifacts.' }, on: ['r', 'r1', 'r2'], show: ['r2'], mark: { r1: 'ok' } },
  ],
};

export const portPublishing: Scene = {
  id: 'scene-port-publishing', title: { ko: '포트 게시: 호스트 포트 → 컨테이너', en: 'Port publishing' }, w: 900, h: 340,
  params: [{ id: 'bind', label: { ko: '게시 방식', en: 'Publish' }, options: [{ v: 'local', label: { ko: '-p 127.0.0.1:8080:80', en: '-p 127.0.0.1:8080:80' } }, { v: 'all', label: { ko: '-p 8080:80', en: '-p 8080:80' } }, { v: 'expose', label: { ko: 'EXPOSE만', en: 'EXPOSE only' } }] }],
  nodes: [
    { id: 'browser', kind: 'user', x: 20, y: 40, w: 160, h: 50, label: '이 호스트의 브라우저', sub: 'http://127.0.0.1:8080' },
    { id: 'other', kind: 'user', x: 20, y: 250, w: 160, h: 50, label: '같은 네트워크의 PC', sub: 'http://호스트IP:8080' },
    { id: 'z', kind: 'zone', x: 215, y: 10, w: 670, h: 320, label: 'Docker Host' },
    { id: 'hostport', kind: 'host', x: 235, y: 130, w: 140, h: 54, label: 'host :8080', sub: '127.0.0.1 / 0.0.0.0' },
    { id: 'proxy', kind: 'shim', x: 405, y: 36, w: 150, h: 54, label: 'docker-proxy', sub: 'loopback 연결 중계' },
    { id: 'nat', kind: 'firewall', x: 405, y: 130, w: 150, h: 54, label: 'iptables NAT', sub: 'DNAT → 172.17.0.2:80' },
    { id: 'docker0', kind: 'network', x: 585, y: 137, w: 92, h: 40, label: 'docker0' },
    { id: 'ctr', kind: 'container', x: 715, y: 120, w: 160, h: 74, label: 'dac-web (nginx)', sub: 'eth0 172.17.0.2:80' },
  ],
  edges: [{ id: 'b1', from: 'browser', to: 'hostport' }, { id: 'o1', from: 'other', to: 'hostport' }, { id: 'lp', from: 'hostport', to: 'proxy', label: 'loopback' }, { id: 'pd', from: 'proxy', to: 'docker0' },
    { id: 'n', from: 'hostport', to: 'nat' }, { id: 'n2', from: 'nat', to: 'docker0' }, { id: 'n3', from: 'docker0', to: 'ctr', label: 'veth' }],
  steps: [
    { caption: { ko: '컨테이너는 자기 네트워크 namespace 안에서 80번 포트를 엽니다. 밖에서는 아직 못 들어옵니다. 이 그림의 경로는 기본 설정(iptables 방화벽 백엔드, userland-proxy 사용)에서의 대표적인 동작입니다.', en: 'nginx listens on :80 inside its own network namespace. The paths shown are the typical behaviour with the defaults (iptables firewall backend, userland-proxy enabled).' }, on: ['ctr'] },
    { when: { bind: 'expose' }, caption: { ko: 'Dockerfile의 EXPOSE 80은 문서일 뿐 포트를 열지 않습니다. 브라우저 접속 실패!', en: 'EXPOSE is documentation only — no access.' }, on: ['browser', 'ctr'], mark: { browser: 'err' } },
    { when: { bind: 'local' }, caption: { ko: '-p 127.0.0.1:8080:80은 호스트의 127.0.0.1에만 게시됩니다. 이 호스트에서 127.0.0.1로 들어온 연결은 docker-proxy가 받아 컨테이너로 다시 연결합니다(userland-proxy 기본값).', en: 'Published on 127.0.0.1 only; loopback connections are relayed by docker-proxy (userland-proxy default).' }, on: ['browser', 'hostport', 'proxy', 'docker0', 'ctr'], flow: ['b1', 'lp', 'pd', 'n3'], mark: { browser: 'ok' } },
    { when: { bind: 'local' }, caption: { ko: '다른 PC에서는 접속할 수 없습니다(Engine 28.0 이상. 그 전 버전은 같은 L2 망에서 닿을 수 있었습니다).', en: 'Other hosts cannot reach it (Engine 28.0+).' }, on: ['other', 'hostport'], mark: { other: 'err' } },
    { when: { bind: 'all' }, caption: { ko: '-p 8080:80은 모든 인터페이스(0.0.0.0)에 게시됩니다. 이 호스트의 브라우저는 앞과 같이 docker-proxy를 거쳐 접속합니다.', en: 'Published on all interfaces; local connections still go through docker-proxy.' }, on: ['browser', 'hostport', 'proxy', 'docker0', 'ctr'], flow: ['b1', 'lp', 'pd', 'n3'], mark: { browser: 'ok' } },
    { when: { bind: 'all' }, caption: { ko: '다른 PC에서 온 패킷은 nat 테이블 규칙이 목적지를 172.17.0.2:80으로 바꿔(DNAT) 브리지로 보냅니다. ufw가 쓰는 INPUT보다 먼저 처리되어 ufw로 막아도 접속됩니다(제한은 DOCKER-USER 체인에). nftables 백엔드, userland-proxy=false, rootless, Docker Desktop에서는 경로가 다릅니다.', en: 'Remote packets are DNATed before ufw (INPUT) sees them — use DOCKER-USER. The path differs with the nftables backend, userland-proxy=false, rootless or Docker Desktop.' }, on: ['other', 'hostport', 'nat', 'docker0', 'ctr'], flow: ['o1', 'n', 'n2', 'n3'], mark: { other: 'warn' } },
  ],
};

export const bridgeDns: Scene = {
  id: 'scene-bridge-dns', title: { ko: '컨테이너 간 통신과 이름 기반 DNS', en: 'Container DNS' }, w: 900, h: 320,
  params: [{ id: 'net', label: { ko: '네트워크', en: 'Network' }, options: [{ v: 'user', label: { ko: '사용자 정의 bridge (dac-net)', en: 'User-defined bridge' } }, { v: 'default', label: { ko: '기본 bridge', en: 'Default bridge' } }] }],
  nodes: [
    { id: 'br', kind: 'network', x: 300, y: 240, w: 300, h: 50, label: 'dac-net (사용자 정의 bridge)', sub: '172.18.0.0/16' },
    { id: 'br0', kind: 'network', x: 300, y: 240, w: 300, h: 50, label: 'docker0 (기본 bridge)', sub: '172.17.0.0/16', hidden: true },
    { id: 'web', kind: 'web', x: 60, y: 100, w: 190, h: 64, label: 'web', sub: 'eth0 (veth)' },
    { id: 'api', kind: 'app', x: 650, y: 100, w: 190, h: 64, label: 'api', sub: 'eth0 (veth)' },
    { id: 'dns', kind: 'daemon', x: 355, y: 14, w: 190, h: 54, label: '내장 DNS', sub: '127.0.0.11 (dockerd)' },
    { id: 'ext', kind: 'host', x: 355, y: 14, w: 190, h: 54, label: '호스트의 DNS 서버', sub: 'resolv.conf 사본', hidden: true },
  ],
  edges: [{ id: 'w', from: 'web', to: 'br', label: 'veth' }, { id: 'a', from: 'api', to: 'br', label: 'veth', off: -8 }, { id: 'ba', from: 'br', to: 'api', off: -8 },
    { id: 'w0', from: 'web', to: 'br0', label: 'veth' }, { id: 'a0', from: 'api', to: 'br0', label: 'veth' },
    { id: 'q', from: 'web', to: 'dns', label: 'api?', off: -11 }, { id: 'r', from: 'dns', to: 'web', label: 'api = 172.18.0.3', off: -11 }, { id: 'qe', from: 'web', to: 'ext', label: 'api?' }],
  steps: [
    { when: { net: 'user' }, caption: { ko: '같은 bridge 네트워크의 컨테이너는 veth 쌍으로 하나의 가상 스위치(bridge)에 꽂혀 있습니다.', en: 'Containers plug into a virtual switch via veth pairs.' }, on: ['web', 'api', 'br'], flow: ['w', 'a'] },
    { when: { net: 'default' }, caption: { ko: '기본 bridge(docker0)에 연결된 컨테이너도 veth 쌍으로 가상 스위치에 꽂혀 있습니다.', en: 'On the default bridge (docker0) containers also plug in via veth pairs.' }, hide: ['br', 'dns'], show: ['br0'], on: ['web', 'api', 'br0'], flow: ['w0', 'a0'] },
    { when: { net: 'user' }, caption: { ko: '사용자 정의 네트워크의 컨테이너는 /etc/resolv.conf가 Docker 내장 DNS(127.0.0.11)를 가리킵니다. 컨테이너 이름 "api"를 물으면 api의 IP를 바로 답하고(자동 서비스 검색), 그 밖의 일반 도메인은 호스트에 설정된 DNS 서버로 넘겨 해석합니다.', en: 'On user-defined networks /etc/resolv.conf points to the embedded DNS (127.0.0.11): it answers container names such as api itself (service discovery) and forwards other names to the host\'s DNS servers.' }, on: ['web', 'dns'], flow: ['q', 'r'], cmd: 'docker exec web nslookup api' },
    { when: { net: 'user' }, caption: { ko: '답을 받은 web은 bridge를 거쳐 api에 직접 연결합니다. DNS는 이름만 알려 줄 뿐 트래픽을 중계하지 않습니다.', en: 'web then connects to api over the bridge; DNS does not relay traffic.' }, on: ['web', 'br', 'api'], flow: ['w', 'ba'], mark: { api: 'ok' }, cmd: 'docker exec web ping api' },
    { when: { net: 'default' }, caption: { ko: '기본 bridge의 컨테이너는 호스트 /etc/resolv.conf의 사본을 받아 호스트와 같은 DNS 서버에 묻습니다. 일반 도메인 이름은 이렇게 정상적으로 해석되지만, 컨테이너 이름은 자동으로 등록되지 않으므로 "api"는 찾지 못합니다.', en: 'Default-bridge containers get a copy of the host resolv.conf and ask the host\'s DNS servers: ordinary domain names resolve, but container names are not registered, so "api" fails.' }, show: ['ext'], on: ['web', 'ext'], flow: ['qe'], mark: { web: 'err' }, cmd: 'ping: bad address \'api\'' },
    { when: { net: 'default' }, caption: { ko: '기본 bridge에서는 다른 컨테이너를 이름으로 찾을 수 없어 IP로 접속해야 합니다(레거시 --link 제외). 그래서 Compose는 프로젝트마다 사용자 정의 네트워크(프로젝트_default)를 만듭니다.', en: 'Other containers are reachable only by IP here (except legacy --link), which is why Compose creates a user-defined network per project.' }, on: ['web', 'api', 'br0'] },
    { when: { net: 'user' }, caption: { ko: 'Compose도 프로젝트마다 사용자 정의 네트워크(프로젝트_default)를 만들어서, 서비스 이름이 곧 DNS 이름이 됩니다.', en: 'Compose creates a user-defined network; service names become DNS names.' }, on: ['br', 'dns'] },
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
    { id: 'net1', kind: 'network', x: 225, y: 22, w: 250, h: 44, label: 'front 네트워크', sub: 'web · api', hidden: true },
    { id: 'net2', kind: 'network', x: 455, y: 264, w: 250, h: 44, label: 'back 네트워크', sub: 'api · db', hidden: true },
    { id: 'vol', kind: 'volume', x: 725, y: 264, w: 150, h: 44, label: 'db-data 볼륨', hidden: true },
    { id: 'db', kind: 'db', x: 695, y: 140, w: 180, h: 60, label: 'db (postgres)', sub: 'healthcheck: pg_isready', hidden: true },
    { id: 'api', kind: 'app', x: 455, y: 140, w: 170, h: 60, label: 'api', sub: 'depends_on: db (healthy)', hidden: true },
    { id: 'web', kind: 'web', x: 225, y: 140, w: 160, h: 60, label: 'web (nginx)', sub: 'depends_on: api', hidden: true },
  ],
  edges: [{ id: 'wa', from: 'web', to: 'api', label: 'depends_on' }, { id: 'ad', from: 'api', to: 'db', label: 'healthy' }, { id: 'dv', from: 'db', to: 'vol' }],
  steps: [
    { caption: { ko: 'Compose가 YAML을 읽어 최종 모델을 만듭니다(보간 · 병합 · include 적용 = docker compose config).', en: 'Compose builds the final model.' }, on: ['yaml'], cmd: 'docker compose config' },
    { caption: { ko: '먼저 네트워크와 볼륨을 만듭니다. 이름 앞에 프로젝트 이름이 붙습니다(예: myapp_front).', en: 'Networks and volumes first, prefixed with the project name.' }, show: ['net1', 'net2', 'vol'], on: ['net1', 'net2', 'vol'] },
    { caption: { ko: 'db를 먼저 시작합니다. api가 condition: service_healthy로 db를 기다리므로, db의 healthcheck가 starting → healthy가 될 때까지 다음으로 넘어가지 않습니다.', en: 'Start db; api waits (service_healthy) until db\'s healthcheck turns healthy.' }, show: ['db'], on: ['db', 'vol'], flow: ['dv'], mark: { db: 'warn' } },
    { caption: { ko: 'db가 healthy → api를 만들고 시작합니다. condition 없이 depends_on만 쓰면 Compose는 "실행됨"까지만 기다립니다.', en: 'db healthy → create and start api. Without a condition Compose only waits for "running".' }, show: ['api'], on: ['db', 'api'], flow: ['ad'], mark: { db: 'ok' } },
    { caption: { ko: '마지막으로 web(depends_on: api)을 시작합니다. 같은 네트워크의 서비스는 서비스 이름(api, db)으로 서로를 찾습니다.', en: 'Finally web (depends_on: api). Services on a shared network find each other by service name.' }, show: ['web'], on: ['web', 'api', 'db'], flow: ['wa'], mark: { web: 'ok', api: 'ok' } },
    { caption: { ko: '설정을 바꾸고 다시 up하면 설정 해시(com.docker.compose.config-hash)가 달라진 서비스만 다시 만듭니다.', en: 'Re-running up recreates only services whose config hash changed.' }, on: ['api'], mark: { api: 'new' }, cmd: 'docker compose up -d' },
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
    { caption: { ko: 'Push: 레지스트리에 없는 레이어만 올리고, config와 매니페스트를 올려 태그를 연결합니다.', en: 'Push uploads missing layers, then the config and manifest.' }, on: ['tag', 'reg'], flow: ['p'], cmd: 'docker push localhost:5000/dac-app:1.0' },
    { caption: { ko: '다른 서버는 레지스트리 호스트의 실제 주소로 Pull해서 실행합니다. localhost:5000은 각 서버 자기 자신을 뜻하고, HTTP 레지스트리라면 TLS나 insecure-registries 설정이 필요합니다.', en: 'Other servers pull by the registry host\'s real address; localhost means themselves, and plain HTTP needs TLS or insecure-registries.' }, show: ['run2'], on: ['reg', 'run2'], flow: ['pl'], mark: { run2: 'ok' } },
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
    { caption: { ko: '패킷이 들어오면 nat 테이블에서 Docker 규칙이 목적지를 컨테이너 IP로 바꿉니다(DNAT). 기본 iptables 방화벽 백엔드 기준의 대표적인 경로입니다.', en: 'Docker DNATs the packet first (typical path with the default iptables firewall backend).' }, on: ['pkt', 'pre'], flow: ['a'] },
    { caption: { ko: '목적지가 컨테이너이므로 INPUT(ufw)이 아니라 FORWARD로 갑니다. 그래서 ufw 규칙을 지나치지 않습니다.', en: 'It goes through FORWARD, not INPUT (ufw).' }, on: ['pre', 'fwd', 'ctr', 'inp'], flow: ['b', 'c'], mark: { inp: 'warn' } },
    { caption: { ko: '사용자 제한 규칙은 DOCKER-USER 체인에 넣거나, 포트를 127.0.0.1에만 게시하세요.', en: 'Use DOCKER-USER or bind to 127.0.0.1.' }, on: ['fwd'], mark: { fwd: 'ok' }, cmd: 'iptables -I DOCKER-USER …' },
  ],
};
