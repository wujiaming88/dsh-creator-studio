import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { satisfies, validRange } from 'semver';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('DSH compatibility admission', () => {
  it('declares a valid bounded range for both supported release lines', () => {
    expect(pkg.engines.dsh).toBe('^0.3.0-rc.2 || ^0.4.0-rc.1');
    expect(validRange(pkg.engines.dsh)).not.toBeNull();
  });

  it.each(['0.3.0-rc.2', '0.3.0-rc.4', '0.3.0', '0.3.9', '0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.1'])('admits DSH %s without an exemption', version => {
    expect(satisfies(version, pkg.engines.dsh)).toBe(true);
  });

  it.each(['0.2.9', '0.3.0-rc.1', '0.4.0-alpha.3', '0.5.0-rc.1', '0.5.0', '1.0.0'])('rejects unsupported DSH %s', version => {
    expect(satisfies(version, pkg.engines.dsh)).toBe(false);
  });

  it('reproduces the old declaration refusing the upgraded runtime', () => {
    expect(satisfies('0.4.0-rc.1', '^0.3.0-rc.2')).toBe(false);
    expect(satisfies('0.4.0-rc.1', pkg.engines.dsh)).toBe(true);
  });
});
