import { describe, it, expect } from 'vitest';
import { lintDockerfile, parseDockerfile } from '../../packages/lint/dockerfile';
const rules = (t: string) => lintDockerfile(t).map((f) => f.rule);

describe('dockerfile lint', () => {
  it('clean file has no findings', () => {
    expect(rules('FROM node:22-alpine AS build\nWORKDIR /app\nCOPY . .\nENV NODE_ENV=production\nEXPOSE 3000/tcp\nUSER node\nCMD ["node", "server.js"]\n')).toEqual([]);
  });
  it('detects common mistakes', () => {
    const r = rules('FROM node AS Build\nfrom alpine\nMAINTAINER me\nENV FOO bar\nARG DB_PASSWORD=x\nWORKDIR app\nEXPOSE 80/TCP 127.0.0.1:80:80\nCMD node a.js\nCMD ["x"]\n');
    for (const x of ['StageNameCasing', 'ConsistentInstructionCasing', 'MaintainerDeprecated', 'LegacyKeyValueFormat', 'SecretsUsedInArgOrEnv', 'WorkdirRelativePath', 'ExposeProtoCasing', 'ExposeInvalidFormat', 'JSONArgsRecommended', 'MultipleInstructionsDisallowed']) expect(r).toContain(x);
  });
  it('stage names and FROM args', () => {
    expect(rules('FROM a AS x\nFROM b AS x\n')).toContain('DuplicateStageName');
    expect(rules('FROM ${BASE}\n')).toContain('UndefinedArgInFrom');
    expect(rules('ARG BASE=alpine\nFROM ${BASE}\n')).not.toContain('UndefinedArgInFrom');
    expect(rules('FROM --platform=linux/amd64 alpine\n')).toContain('FromPlatformFlagConstDisallowed');
    expect(rules('FROM alpine as base\n')).toContain('FromAsCasing');
  });
  it('joins continuations and flags empty continuation', () => {
    const p = parseDockerfile('FROM a\nRUN apk add \\\n  curl\n');
    expect(p[1].args).toContain('curl');
    expect(rules('FROM a\nRUN echo \\\n\n  hi\n')).toContain('NoEmptyContinuation');
  });
});
