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
  it('covers *_KEY names and any letter case (functional audit)', () => {
    expect(mask('-e API_KEY=k-123 -e Db_Password=mixed -e AWS_SECRET_ACCESS_KEY=x')).toBe('-e API_KEY=•••••• -e Db_Password=•••••• -e AWS_SECRET_ACCESS_KEY=••••••');
    expect(mask('{"env":{"apiKey":"abc"}}')).toBe('{"env":{"apiKey":"••••••"}}');
    expect(mask('MONKEY=banana KEYBOARD=us')).toBe('MONKEY=banana KEYBOARD=us');
  });
  it('covers quoted values with spaces, URL passwords, docker auth and bearer tokens (review)', () => {
    expect(mask('MYSQL_ROOT_PASSWORD="pa ss" next')).toBe('MYSQL_ROOT_PASSWORD="••••••" next');
    expect(mask('DATABASE_URL=postgres://app:hunter2@db:5432/x')).toBe('DATABASE_URL=postgres://app:••••••@db:5432/x');
    expect(mask('{"auths":{"r:5000":{"auth":"dTpw"}}}')).toBe('{"auths":{"r:5000":{"auth":"••••••"}}}');
    expect(mask('Authorization: Bearer eyJ.abc-123')).not.toContain('eyJ');
    expect(mask('AUTHOR=kim http://example.com/a')).toBe('AUTHOR=kim http://example.com/a');
  });
});
