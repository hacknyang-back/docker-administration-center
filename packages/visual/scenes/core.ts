// Concept scenes: architecture, install, pull, lifecycle, VM vs container, namespaces/cgroups.
import type { Scene } from '../types.ts';

export const architecture: Scene = {
  id: 'scene-architecture', title: { ko: 'docker run 한 줄이 실행되는 길', en: 'What happens on docker run' }, w: 900, h: 470,
  refs: ['engine-overview', 'containerd-store'],
  nodes: [
    { id: 'z-user', kind: 'zone', x: 10, y: 10, w: 250, h: 450, label: '사용자 영역', sub: 'Client' },
    { id: 'z-host', kind: 'zone', x: 290, y: 10, w: 420, h: 450, label: 'Docker Host', sub: 'Ubuntu 22.04' },
    { id: 'user', kind: 'cat', x: 95, y: 34, w: 80, h: 76, label: '' },
    { id: 'cli', kind: 'cli', x: 40, y: 130, w: 190, h: 48, label: 'docker CLI', sub: 'docker run nginx' },
    { id: 'plugins', kind: 'plugin', x: 40, y: 200, w: 190, h: 44, label: 'CLI 플러그인', sub: 'compose · buildx' },
    { id: 'dac', kind: 'plugin', x: 40, y: 262, w: 190, h: 44, label: 'DAC', sub: 'Engine API 클라이언트' },
    { id: 'sock', kind: 'socket', x: 320, y: 40, w: 360, h: 44, label: 'Unix socket', sub: '/var/run/docker.sock (group: docker)' },
    { id: 'dockerd', kind: 'daemon', x: 320, y: 112, w: 360, h: 56, label: 'dockerd (Docker Daemon)', sub: 'REST API /v1.xx · 이미지 · 네트워크 · 볼륨 · BuildKit' },
    { id: 'containerd', kind: 'containerd', x: 320, y: 200, w: 360, h: 52, label: 'containerd', sub: 'image store · snapshotter(overlayfs) · 생명주기' },
    { id: 'shim', kind: 'shim', x: 320, y: 282, w: 170, h: 44, label: 'containerd-shim', sub: '컨테이너당 1개' },
    { id: 'runc', kind: 'runc', x: 510, y: 282, w: 170, h: 44, label: 'runc', sub: 'OCI runtime' },
    { id: 'kernel', kind: 'kernel', x: 320, y: 356, w: 360, h: 50, label: 'Linux Kernel', sub: 'namespaces · cgroups · seccomp · AppArmor' },
    { id: 'ctr', kind: 'container', x: 510, y: 414, w: 170, h: 38, label: 'nginx 컨테이너', hidden: true },
    { id: 'registry', kind: 'registry', x: 740, y: 190, w: 150, h: 70, label: 'Registry', sub: 'Docker Hub' },
  ],
  edges: [
    { id: 'e1', from: 'cli', to: 'sock', label: 'HTTP' }, { id: 'e1b', from: 'dac', to: 'sock' },
    { id: 'e2', from: 'sock', to: 'dockerd' }, { id: 'e3', from: 'dockerd', to: 'containerd', label: 'gRPC' },
    { id: 'e4', from: 'registry', to: 'dockerd', label: 'pull (HTTPS)' }, { id: 'e5', from: 'containerd', to: 'shim' },
    { id: 'e6', from: 'shim', to: 'runc' }, { id: 'e7', from: 'runc', to: 'kernel', label: 'clone()' }, { id: 'e8', from: 'kernel', to: 'ctr' },
  ],
  steps: [
    { caption: { ko: '사용자가 터미널에 docker run nginx 를 입력합니다.', en: 'You type docker run nginx.' }, on: ['user', 'cli'], cmd: 'docker run -d nginx' },
    { caption: { ko: 'CLI는 명령을 Engine API 요청(POST /containers/create)으로 바꿔 Unix socket으로 보냅니다.', en: 'The CLI turns it into an Engine API call over the Unix socket.' }, on: ['cli', 'sock'], flow: ['e1'] },
    { caption: { ko: 'socket 뒤에서 기다리던 dockerd가 요청을 받습니다. DAC도 같은 API를 씁니다.', en: 'dockerd receives it. DAC uses the same API.' }, on: ['sock', 'dockerd', 'dac'], flow: ['e2', 'e1b'] },
    { caption: { ko: '이미지가 없으면 dockerd가 Registry에서 매니페스트·config·레이어를 받아 containerd에 저장합니다(containerd image store 기준).', en: 'If the image is missing, dockerd fetches manifest, config and layers from the registry and stores them in containerd (containerd image store).' }, on: ['registry', 'containerd', 'dockerd'], flow: ['e4', 'e3'] },
    { caption: { ko: 'containerd가 컨테이너마다 shim을 띄우고, shim이 runc를 호출합니다.', en: 'containerd starts a shim per container, which calls runc.' }, on: ['containerd', 'shim', 'runc'], flow: ['e5', 'e6'] },
    { caption: { ko: 'runc가 커널의 namespace와 cgroup으로 격리된 프로세스를 만들고 종료합니다. 이것이 컨테이너입니다.', en: 'runc asks the kernel for namespaces + cgroups. That process is the container.' }, on: ['runc', 'kernel', 'ctr'], flow: ['e7', 'e8'], show: ['ctr'], mark: { ctr: 'ok' } },
    { caption: { ko: '실행 중에는 shim이 컨테이너를 붙잡고 있어서 dockerd를 재시작해도(live-restore) 컨테이너가 살아 있을 수 있습니다.', en: 'The shim keeps the container alive even if dockerd restarts (live-restore).' }, on: ['shim', 'ctr'] },
  ],
};

export const install: Scene = {
  id: 'scene-install', title: { ko: 'APT 저장소로 Docker가 설치되는 과정', en: 'Installing Docker from the apt repository' }, w: 900, h: 400,
  nodes: [
    { id: 'apt', kind: 'pkg', x: 30, y: 40, w: 160, h: 50, label: 'APT', sub: 'apt update / install' },
    { id: 'key', kind: 'file', x: 30, y: 130, w: 160, h: 50, label: 'GPG 키', sub: '/etc/apt/keyrings/docker.asc' },
    { id: 'src', kind: 'file', x: 30, y: 220, w: 160, h: 50, label: 'docker.sources', sub: 'Suites: jammy · stable' },
    { id: 'repo', kind: 'registry', x: 260, y: 40, w: 200, h: 50, label: 'download.docker.com', sub: 'linux/ubuntu' },
    { id: 'p1', kind: 'pkg', x: 520, y: 20, w: 170, h: 40, label: 'docker-ce', sub: 'Engine (dockerd)' },
    { id: 'p2', kind: 'pkg', x: 520, y: 70, w: 170, h: 40, label: 'docker-ce-cli', sub: 'docker 명령' },
    { id: 'p3', kind: 'pkg', x: 520, y: 120, w: 170, h: 40, label: 'containerd.io', sub: 'containerd + runc' },
    { id: 'p4', kind: 'pkg', x: 520, y: 170, w: 170, h: 40, label: 'docker-buildx-plugin', sub: 'BuildKit 클라이언트' },
    { id: 'p5', kind: 'pkg', x: 520, y: 220, w: 170, h: 40, label: 'docker-compose-plugin', sub: 'docker compose' },
    { id: 'systemd', kind: 'host', x: 260, y: 300, w: 200, h: 50, label: 'systemd', sub: 'docker.service · containerd.service' },
    { id: 'dockerd', kind: 'daemon', x: 520, y: 300, w: 170, h: 50, label: 'dockerd', sub: 'running', hidden: true },
    { id: 'hello', kind: 'container', x: 730, y: 300, w: 150, h: 50, label: 'hello-world', sub: 'Hello from Docker!', hidden: true },
    { id: 'cat', kind: 'cat', x: 760, y: 120, w: 100, h: 94, label: '' },
  ],
  edges: [
    { id: 'k', from: 'key', to: 'apt', label: '서명 검증' }, { id: 's', from: 'src', to: 'apt' }, { id: 'r', from: 'apt', to: 'repo', label: 'HTTPS' },
    { id: 'd1', from: 'repo', to: 'p1' }, { id: 'd2', from: 'repo', to: 'p2' }, { id: 'd3', from: 'repo', to: 'p3' }, { id: 'd4', from: 'repo', to: 'p4' }, { id: 'd5', from: 'repo', to: 'p5' },
    { id: 'sd', from: 'systemd', to: 'dockerd', label: 'start' }, { id: 'hw', from: 'dockerd', to: 'hello', label: 'run' },
  ],
  steps: [
    { caption: { ko: 'Ubuntu 기본 저장소의 docker.io는 배포판이 만든 비공식 패키지입니다. 공식 패키지를 쓰려고 Docker 저장소를 추가합니다.', en: 'We add Docker\'s own apt repository.' }, on: ['apt', 'cat'] },
    { caption: { ko: 'GPG 키를 받아 둡니다. APT가 패키지가 진짜 Docker 것인지 서명으로 확인합니다.', en: 'Download the GPG key so apt can verify signatures.' }, on: ['key', 'apt'], flow: ['k'], cmd: 'curl -fsSL …/gpg -o /etc/apt/keyrings/docker.asc' },
    { caption: { ko: 'deb822 형식 docker.sources 파일에 저장소 주소, 코드네임(jammy), 채널(stable), 서명 키를 적습니다.', en: 'Write docker.sources (URIs, Suites, Components, Signed-By).' }, on: ['src', 'apt'], flow: ['s'] },
    { caption: { ko: 'apt update: 새 저장소의 패키지 목록을 HTTPS로 내려받습니다.', en: 'apt update fetches the package index.' }, on: ['apt', 'repo'], flow: ['r'], cmd: 'sudo apt update' },
    { caption: { ko: '패키지 5종을 설치합니다. 각각 Engine, CLI, containerd, Buildx, Compose 입니다.', en: 'Install the five packages.' }, on: ['repo', 'p1', 'p2', 'p3', 'p4', 'p5'], flow: ['d1', 'd2', 'd3', 'd4', 'd5'], mark: { p1: 'new', p2: 'new', p3: 'new', p4: 'new', p5: 'new' } },
    { caption: { ko: 'systemd가 containerd와 docker 서비스를 시작합니다. Ubuntu는 부팅 시 자동 시작이 기본입니다.', en: 'systemd starts the services.' }, on: ['systemd', 'dockerd'], flow: ['sd'], show: ['dockerd'], mark: { dockerd: 'ok' } },
    { caption: { ko: 'hello-world 컨테이너가 메시지를 출력하면 설치 성공입니다!', en: 'hello-world prints its message — success!' }, on: ['dockerd', 'hello', 'cat'], flow: ['hw'], show: ['hello'], mark: { hello: 'ok', cat: 'ok' }, cmd: 'sudo docker run hello-world' },
  ],
};

export const pull: Scene = {
  id: 'scene-pull', title: { ko: '이미지 Pull: 매니페스트 → config + 레이어 → 스냅샷', en: 'Image pull' }, w: 900, h: 340,
  nodes: [
    { id: 'reg', kind: 'registry', x: 20, y: 130, w: 160, h: 80, label: 'docker.io', sub: 'library/nginx:latest' },
    { id: 'idx', kind: 'file', x: 215, y: 28, w: 200, h: 48, label: '이미지 인덱스', sub: 'manifests[]: amd64 · arm64 · …' },
    { id: 'man', kind: 'file', x: 215, y: 112, w: 200, h: 48, label: '매니페스트 (amd64)', sub: 'config 1개 + layers[]', hidden: true },
    { id: 'blobs', kind: 'zone', x: 445, y: 6, w: 210, h: 226, label: 'blob (digest로 주소)', hidden: true },
    { id: 'cfg', kind: 'file', x: 455, y: 30, w: 190, h: 48, label: 'config (JSON)', sub: 'Env · Cmd · rootfs.diff_ids', hidden: true },
    { id: 'l1', kind: 'layer', x: 455, y: 92, w: 190, h: 34, label: 'layer 1 (tar+gzip)', hidden: true },
    { id: 'l2', kind: 'layer', x: 455, y: 138, w: 190, h: 34, label: 'layer 2 (tar+gzip)', hidden: true },
    { id: 'l3', kind: 'layer', x: 455, y: 184, w: 190, h: 34, label: 'layer n (tar+gzip)', hidden: true },
    { id: 'store', kind: 'containerd', x: 690, y: 87, w: 190, h: 64, label: 'content store', sub: 'blob 원본 · digest로 보관', hidden: true },
    { id: 'snap', kind: 'containerd', x: 690, y: 200, w: 190, h: 64, label: 'snapshotter', sub: 'overlayfs 스냅샷', hidden: true },
    { id: 'tag', kind: 'note', x: 215, y: 290, label: 'tag(latest)는 바뀔 수 있는 이름, digest(sha256:…)는 내용 주소' },
  ],
  edges: [
    { id: 'a', from: 'reg', to: 'idx' }, { id: 'b', from: 'idx', to: 'man', label: '플랫폼 선택' },
    { id: 'cc', from: 'man', to: 'cfg' }, { id: 'c1', from: 'man', to: 'l1' }, { id: 'c2', from: 'man', to: 'l2' }, { id: 'c3', from: 'man', to: 'l3' },
    { id: 'sb', from: 'blobs', to: 'store', label: '저장' },
    { id: 'u', from: 'store', to: 'snap', label: '레이어만 풀기' },
  ],
  steps: [
    { caption: { ko: '이름 nginx는 docker.io/library/nginx:latest 의 줄임입니다.', en: 'nginx = docker.io/library/nginx:latest' }, on: ['reg'], cmd: 'docker pull nginx' },
    { caption: { ko: '먼저 이미지 인덱스를 받아 내 플랫폼(linux/amd64)에 맞는 매니페스트를 고릅니다.', en: 'The index points to per-platform manifests; pick linux/amd64.' }, on: ['reg', 'idx', 'man'], flow: ['a', 'b'], show: ['man'] },
    { caption: { ko: '매니페스트에는 config 1개와 layers 목록이 각각 digest·크기와 함께 적혀 있습니다. config는 레이어가 아닌 별도 JSON 객체입니다.', en: 'The manifest lists one config and the layers, each by digest and size. The config is a JSON object, not a layer.' }, on: ['man', 'cfg', 'l1', 'l2', 'l3'], flow: ['cc', 'c1', 'c2', 'c3'], show: ['blobs', 'cfg', 'l1', 'l2', 'l3'] },
    { caption: { ko: 'config에는 Env·Cmd·Entrypoint 같은 실행 설정, 풀린 레이어의 digest 목록(rootfs.diff_ids), history가 들어 있습니다. 파일 내용은 레이어에만 있습니다.', en: 'The config holds run settings (Env, Cmd, Entrypoint), rootfs.diff_ids and history. Files live only in layers.' }, on: ['cfg'], mark: { cfg: 'new' } },
    { caption: { ko: 'dockerd가 config와 아직 없는 레이어 blob을 병렬로(기본 3개씩) 받아 digest를 확인하고 containerd content store에 원본 그대로 저장합니다. 이미 있는 blob은 건너뜁니다.', en: 'dockerd downloads the config and missing layer blobs in parallel (3 by default), checks digests and stores them as-is in the content store.' }, on: ['blobs', 'cfg', 'l1', 'l2', 'l3', 'store'], flow: ['sb'], show: ['store'] },
    { caption: { ko: '레이어만 layer 1부터 순서대로 풀어 overlayfs 스냅샷으로 쌓습니다. config는 풀지 않고, 컨테이너를 만들 때 설정으로 읽힙니다(containerd image store 기준).', en: 'Only layers are unpacked, in order, into overlayfs snapshots. The config is read as settings when a container is created.' }, on: ['store', 'snap', 'l1', 'l2', 'l3'], flow: ['u'], show: ['snap'], mark: { snap: 'ok' } },
    { caption: { ko: 'docker pull 마지막 줄의 Digest는 이미지 인덱스의 내용 주소입니다. 같은 digest면 어디서나 같은 내용입니다.', en: 'The Digest on the last line addresses the image index; same digest, same content.' }, on: ['tag', 'idx'] },
  ],
};

export const lifecycle: Scene = {
  id: 'scene-lifecycle', title: { ko: '컨테이너 생애주기', en: 'Container lifecycle' }, w: 900, h: 300,
  nodes: [
    { id: 'created', kind: 'container', x: 30, y: 120, w: 130, h: 50, label: 'created', sub: 'docker create' },
    { id: 'running', kind: 'container', x: 250, y: 120, w: 130, h: 50, label: 'running', sub: 'docker start' },
    { id: 'paused', kind: 'shim', x: 250, y: 20, w: 130, h: 50, label: 'paused', sub: 'cgroup freezer' },
    { id: 'restarting', kind: 'network', x: 250, y: 220, w: 130, h: 50, label: 'restarting', sub: 'restart policy' },
    { id: 'exited', kind: 'host', x: 480, y: 120, w: 130, h: 50, label: 'exited', sub: 'exit code' },
    { id: 'removed', kind: 'firewall', x: 710, y: 120, w: 150, h: 50, label: 'removed', sub: 'writable layer 삭제' },
  ],
  edges: [{ id: 's', from: 'created', to: 'running', label: 'start' }, { id: 'p', from: 'running', to: 'paused', label: 'pause', off: -8 }, { id: 'u', from: 'paused', to: 'running', label: 'unpause', off: -8 },
    { id: 'x', from: 'running', to: 'exited', label: 'stop / kill / 종료', off: -8 }, { id: 'st', from: 'exited', to: 'running', dashed: true, label: 'start', off: -8 },
    { id: 'r', from: 'running', to: 'restarting', label: '종료 + 정책', off: -8 }, { id: 'r2', from: 'restarting', to: 'running', label: '지연 후 start', off: -8 }, { id: 'rm', from: 'exited', to: 'removed', label: 'rm' }],
  steps: [
    { caption: { ko: 'create: 이미지 위에 쓰기 레이어를 만들고 설정을 저장하지만 아직 프로세스는 없습니다.', en: 'create: writable layer + config, no process yet.' }, on: ['created'] },
    { caption: { ko: 'start: 프로세스(PID 1)가 시작되어 running 상태가 됩니다. docker run = create + start.', en: 'start: PID 1 runs.' }, on: ['created', 'running'], flow: ['s'] },
    { caption: { ko: 'pause: cgroup freezer로 프로세스를 얼립니다. 메모리는 그대로입니다.', en: 'pause freezes processes.' }, on: ['running', 'paused'], flow: ['p', 'u'] },
    { caption: { ko: 'stop: SIGTERM을 보내고 10초(기본) 후에도 안 끝나면 SIGKILL. 종료 코드가 남습니다.', en: 'stop: SIGTERM, then SIGKILL after timeout.' }, on: ['running', 'exited'], flow: ['x'] },
    { caption: { ko: '재시작 정책이 있으면 프로세스가 끝날 때 exited가 아니라 restarting이 되고, 잠시 뒤 다시 running이 됩니다. on-failure는 0이 아닌 종료 코드일 때만, docker stop으로 멈춘 컨테이너는 바로 재시작하지 않습니다.', en: 'With a restart policy the container goes to restarting (not exited) and back to running after a delay. on-failure only for non-zero exits; a manual docker stop is not restarted.' }, on: ['running', 'restarting'], flow: ['r', 'r2'] },
    { caption: { ko: 'rm: 컨테이너와 쓰기 레이어가 지워집니다. 이름 있는 볼륨은 남습니다(익명 볼륨은 rm -v일 때 함께 삭제).', en: 'rm deletes the container and its writable layer; named volumes remain (anonymous ones go with rm -v).' }, on: ['exited', 'removed'], flow: ['rm'], mark: { removed: 'warn' } },
  ],
};

export const vmVsContainer: Scene = {
  id: 'scene-vm-container', title: { ko: '가상머신 vs 컨테이너', en: 'VM vs container' }, w: 900, h: 330,
  params: [{ id: 'mode', label: { ko: '보기', en: 'View' }, options: [{ v: 'vm', label: { ko: '가상머신', en: 'VM' } }, { v: 'ct', label: { ko: '컨테이너', en: 'Container' } }] }],
  nodes: [
    { id: 'hw', kind: 'kernel', x: 60, y: 270, w: 780, h: 40, label: '하드웨어 (CPU · RAM · Disk)' },
    { id: 'hostos', kind: 'host', x: 60, y: 220, w: 780, h: 40, label: 'Host OS / Linux Kernel' },
    { id: 'hyp', kind: 'runc', x: 60, y: 170, w: 780, h: 40, label: 'Hypervisor (VMware 등)', hidden: true },
    { id: 'eng', kind: 'daemon', x: 60, y: 170, w: 780, h: 40, label: 'Docker Engine', hidden: true },
    ...[0, 1, 2].flatMap((i) => [
      { id: `gos${i}`, kind: 'file' as const, x: 60 + i * 270, y: 110, w: 240, h: 50, label: 'Guest OS (커널 포함)', sub: '자체 커널 · 부팅 필요', hidden: true },
      { id: `app${i}`, kind: 'app' as const, x: 60 + i * 270, y: 50, w: 240, h: 50, label: `App ${i + 1} + 라이브러리`, hidden: true },
      { id: `ct${i}`, kind: 'container' as const, x: 60 + i * 270, y: 100, w: 240, h: 60, label: `컨테이너 ${i + 1}`, sub: '앱 + 라이브러리 · 커널 없음', hidden: true },
    ]),
  ],
  edges: [],
  steps: [
    { when: { mode: 'vm' }, caption: { ko: '하이퍼바이저가 VM마다 가상 하드웨어(CPU·메모리·디스크)를 나눠 주고, 각 VM은 자기 Guest OS(커널)를 부팅합니다.', en: 'Each VM boots its own guest kernel on a hypervisor.' }, show: ['hyp', 'gos0', 'gos1', 'gos2', 'app0', 'app1', 'app2'] },
    { when: { mode: 'vm' }, caption: { ko: '커널까지 분리되어 격리는 강하지만, VM마다 OS를 따로 부팅하므로 무겁습니다. DAC의 기준 환경(VMware VM)도 이 그림의 VM 한 칸입니다.', en: 'Strong isolation, but each VM boots its own OS. DAC targets a VMware VM like one of these.' }, on: ['gos0', 'gos1', 'gos2', 'hyp'] },
    { when: { mode: 'ct' }, caption: { ko: '컨테이너는 호스트 커널 하나를 공유하고, 프로세스를 namespace/cgroup으로 격리합니다. Docker Engine은 컨테이너를 만들고 관리할 뿐, 컨테이너의 시스템 호출은 Engine을 거치지 않고 커널로 바로 갑니다.', en: 'Containers share the host kernel, isolated by namespaces/cgroups. The Engine creates and manages them; their system calls go straight to the kernel.' }, show: ['eng', 'ct0', 'ct1', 'ct2'] },
    { when: { mode: 'ct' }, caption: { ko: 'Guest OS가 없어 가볍고 빠르게 시작합니다. 대신 커널은 호스트와 같습니다(uname -r 결과가 같음).', en: 'No guest OS: light and fast; same kernel as the host.' }, on: ['ct0', 'ct1', 'ct2', 'hostos'], cmd: 'docker run --rm alpine uname -r' },
  ],
};

export const namespaces: Scene = {
  id: 'scene-namespaces', title: { ko: 'Namespace로 격리, cgroup으로 제한', en: 'Namespaces isolate, cgroups limit' }, w: 900, h: 330,
  params: [{ id: 'mem', label: { ko: '메모리 사용', en: 'Memory use' }, options: [{ v: 'ok', label: { ko: '제한 이내', en: 'Under limit' } }, { v: 'oom', label: { ko: '제한 초과', en: 'Over limit' } }] }],
  nodes: [
    { id: 'kernel', kind: 'kernel', x: 40, y: 270, w: 820, h: 44, label: 'Linux Kernel (하나를 공유)' },
    { id: 'ct', kind: 'zone', x: 40, y: 20, w: 520, h: 230, label: '컨테이너 dac-web', sub: 'runc가 만든 격리 공간' },
    { id: 'pid', kind: 'container', x: 60, y: 70, w: 150, h: 46, label: 'pid ns', sub: '내 안에서 PID 1' },
    { id: 'net', kind: 'network', x: 220, y: 70, w: 150, h: 46, label: 'net ns', sub: 'eth0 · 자체 IP' },
    { id: 'mnt', kind: 'volume', x: 380, y: 70, w: 160, h: 46, label: 'mnt ns', sub: '이미지 루트 FS' },
    { id: 'uts', kind: 'file', x: 60, y: 130, w: 150, h: 40, label: 'uts ns', sub: 'hostname' },
    { id: 'ipc', kind: 'file', x: 220, y: 130, w: 150, h: 40, label: 'ipc ns' },
    { id: 'user', kind: 'file', x: 380, y: 130, w: 160, h: 40, label: 'user ns (선택)', sub: 'userns-remap' },
    { id: 'cg', kind: 'runc', x: 60, y: 186, w: 480, h: 50, label: 'cgroup v2', sub: 'memory.max=256M · cpu.max · pids.max' },
    { id: 'sec', kind: 'firewall', x: 600, y: 40, w: 260, h: 60, label: 'seccomp · AppArmor', sub: '시스템 호출 필터 · 접근 제어' },
    { id: 'caps', kind: 'firewall', x: 600, y: 120, w: 260, h: 50, label: 'capabilities', sub: 'root 권한을 잘게 나눔' },
    { id: 'oom', kind: 'firewall', x: 600, y: 190, w: 260, h: 50, label: 'OOM Killer', sub: 'Exit 137 · OOMKilled=true', hidden: true },
  ],
  edges: [{ id: 'k', from: 'cg', to: 'kernel' }, { id: 'o', from: 'cg', to: 'oom' }],
  steps: [
    { caption: { ko: '컨테이너는 특별한 VM이 아니라, 여러 namespace로 "자기만의 세상"을 보는 평범한 리눅스 프로세스입니다.', en: 'A container is a normal process with namespaces.' }, on: ['pid', 'net', 'mnt', 'uts', 'ipc'] },
    { caption: { ko: 'pid namespace 때문에 컨테이너 안에서는 앱이 PID 1입니다. 신호 처리 책임이 생깁니다(--init).', en: 'Inside, the app is PID 1.' }, on: ['pid'], cmd: 'docker exec dac-web ps' },
    { caption: { ko: 'cgroup은 사용할 수 있는 CPU·메모리·프로세스 수를 제한합니다.', en: 'cgroups cap CPU, memory, pids.' }, on: ['cg', 'kernel'], flow: ['k'], cmd: 'docker run --memory 256m …' },
    { when: { mem: 'ok' }, caption: { ko: '제한 이내에서는 정상 동작합니다. docker stats로 사용량/제한을 볼 수 있습니다.', en: 'Under the limit all is fine.' }, on: ['cg'], mark: { cg: 'ok' } },
    { when: { mem: 'oom' }, caption: { ko: '제한을 넘으면 커널 OOM Killer가 그 cgroup 안의 프로세스를 죽입니다. 메인 프로세스가 죽으면 Exit code 137(128+SIGKILL)이고 OOMKilled=true로 기록됩니다.', en: 'Over the limit, the OOM killer strikes: exit 137.' }, on: ['cg', 'oom'], flow: ['o'], show: ['oom'], mark: { oom: 'err', cg: 'err' } },
    { caption: { ko: 'seccomp·AppArmor·capabilities가 root로 실행되더라도 할 수 있는 일을 줄입니다.', en: 'seccomp, AppArmor and capabilities reduce what even root can do.' }, on: ['sec', 'caps'] },
  ],
};
