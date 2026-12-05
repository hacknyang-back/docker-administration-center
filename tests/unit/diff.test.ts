import { describe, it, expect } from 'vitest';
import { lineDiff } from '../../packages/lint/diff.ts';

describe('lineDiff', () => {
  it('marks added, removed and kept lines', () => {
    const d = lineDiff('{\n  "a": 1\n}', '{\n  "a": 2,\n  "b": 3\n}');
    expect(d.map((x) => x.op + x.text)).toEqual([' {', '-  "a": 1', '+  "a": 2,', '+  "b": 3', ' }']);
  });
  it('identical text has no changes', () => expect(lineDiff('x\ny', 'x\ny').every((l) => l.op === ' ')).toBe(true));
});
