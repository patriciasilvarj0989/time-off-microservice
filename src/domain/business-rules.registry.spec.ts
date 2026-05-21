import { BUSINESS_RULES, findRule } from './business-rules.registry';

describe('business rule registry', () => {
  it('contains BR-001..BR-012', () => {
    const ids = BUSINESS_RULES.map((r) => r.id).sort();
    expect(ids).toEqual([
      'BR-001',
      'BR-002',
      'BR-003',
      'BR-004',
      'BR-005',
      'BR-006',
      'BR-007',
      'BR-008',
      'BR-009',
      'BR-010',
      'BR-011',
      'BR-012',
    ]);
  });

  it('every rule has tests + docs references', () => {
    for (const rule of BUSINESS_RULES) {
      expect(rule.tests.length).toBeGreaterThan(0);
      expect(rule.docs).toMatch(/docs\/.*\.md/);
    }
  });

  it('findRule returns the matching rule', () => {
    expect(findRule('BR-004')?.module).toBe('time-off');
    expect(findRule('BR-XYZ')).toBeUndefined();
  });
});
