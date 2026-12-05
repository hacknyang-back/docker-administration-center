import { describe, it, expect, beforeAll } from 'vitest';

let mask: (s: string) => string;
beforeAll(async () => { process.env.DAC_DB = ':memory:'; ({ mask } = await import('../../apps/server/lib/jobs.ts')); });

describe('mask', () => {
  it('hides env-style, JSON-key and flag secrets', () => {
    expect(mask('MYSQL_ROOT_PASSWORD=s3cret ok')).toBe('MYSQL_ROOT_PASSWORD=•••••• ok');
    expect(mask('{"user":"u","token":"abc123","x":1}')).toBe('{"user":"u","token":"••••••","x":1}');
    expect(mask('password: hunter2')).toBe('password: ••••••');
    expect(mask('docker ps')).toBe('docker ps');
  });
});
