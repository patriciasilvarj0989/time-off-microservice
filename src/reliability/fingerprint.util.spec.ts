import { checksum, fingerprint } from './fingerprint.util';

describe('fingerprint util', () => {
  it('produces stable fingerprint for the same logical payload', () => {
    const a = fingerprint({ b: 1, a: 2 });
    const b = fingerprint({ a: 2, b: 1 });
    expect(a).toBe(b);
  });

  it('differs when payload differs', () => {
    expect(fingerprint({ x: 1 })).not.toBe(fingerprint({ x: 2 }));
  });

  it('checksum is short, hex, and deterministic', () => {
    const c = checksum({ employeeId: 'e1', amount: 5 });
    expect(c).toMatch(/^[a-f0-9]{16}$/);
    expect(c).toBe(checksum({ employeeId: 'e1', amount: 5 }));
  });
});
