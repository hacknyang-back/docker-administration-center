import { describe, it, expect } from 'vitest';
import { parseBuildLog } from '../../packages/lint/buildlog';

const LOG = `#0 building with "default" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 312B done
#1 DONE 0.0s

#4 [1/3] FROM docker.io/library/node:22-alpine@sha256:abc
#4 DONE 0.1s

#5 [2/3] WORKDIR /app
#5 CACHED

#6 [3/3] COPY server.js .
#6 DONE 0.2s

#7 [3/3] RUN false
#7 ERROR: process "/bin/sh -c false" did not complete successfully: exit code: 1
`;
describe('parseBuildLog', () => {
  it('extracts steps with cached/done/error', () => {
    const s = parseBuildLog(LOG);
    expect(s.map((x) => x.n)).toEqual([0, 1, 4, 5, 6, 7]);
    expect(s.find((x) => x.n === 5)).toMatchObject({ cached: true, name: '[2/3] WORKDIR /app' });
    expect(s.find((x) => x.n === 6)).toMatchObject({ done: true, sec: 0.2, cached: false });
    expect(s.find((x) => x.n === 7)?.error).toBe(true);
  });
});
