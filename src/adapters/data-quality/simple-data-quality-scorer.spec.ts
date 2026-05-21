import { SimpleDataQualityScorer } from './simple-data-quality-scorer';

describe('SimpleDataQualityScorer (BR-008)', () => {
  it('returns a perfect score for fresh complete consistent data', () => {
    const scorer = new SimpleDataQualityScorer();
    const score = scorer.score({
      dataset: 'balance_snapshots',
      lastUpdatedAt: new Date().toISOString(),
      completenessRatio: 1,
      driftMagnitude: 0,
    });
    expect(score.freshness).toBeCloseTo(1, 1);
    expect(score.completeness).toBe(1);
    expect(score.consistency).toBe(1);
    expect(score.confidence).toBeGreaterThan(0.95);
  });

  it('lowers confidence for stale + drifted data', () => {
    const scorer = new SimpleDataQualityScorer();
    const old = new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString();
    const score = scorer.score({
      dataset: 'balance_snapshots',
      lastUpdatedAt: old,
      completenessRatio: 0.9,
      driftMagnitude: 5,
    });
    expect(score.freshness).toBe(0);
    expect(score.consistency).toBeLessThan(1);
    expect(score.confidence).toBeLessThan(0.8);
  });

  it('records history per dataset', () => {
    const scorer = new SimpleDataQualityScorer();
    const s = scorer.score({ dataset: 'x' });
    scorer.record(s);
    expect(scorer.history('x')).toHaveLength(1);
    expect(scorer.history('y')).toHaveLength(0);
  });
});
