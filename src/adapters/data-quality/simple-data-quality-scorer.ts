import { Injectable } from '@nestjs/common';
import {
  DataQualityInput,
  DataQualityPort,
  DataQualityScore,
} from '../../ports/data-quality.ports';

@Injectable()
export class SimpleDataQualityScorer implements DataQualityPort {
  private readonly historyByDataset = new Map<string, DataQualityScore[]>();

  score(input: DataQualityInput): DataQualityScore {
    const now = Date.now();
    const last = input.lastUpdatedAt
      ? new Date(input.lastUpdatedAt).getTime()
      : now;
    const ageHours = Math.max(0, (now - last) / (1000 * 60 * 60));
    const freshness = Math.max(0, 1 - ageHours / 24);
    const completeness = input.completenessRatio ?? 1;
    const drift = input.driftMagnitude ?? 0;
    const consistency = Math.max(0, 1 - Math.min(1, drift / 10));
    const confidence = Math.round(
      ((freshness * 0.4 + completeness * 0.3 + consistency * 0.3) * 100),
    ) / 100;
    return {
      dataset: input.dataset,
      freshness: Number(freshness.toFixed(3)),
      completeness: Number(completeness.toFixed(3)),
      consistency: Number(consistency.toFixed(3)),
      confidence,
      observedAt: new Date().toISOString(),
    };
  }

  record(score: DataQualityScore): void {
    const arr = this.historyByDataset.get(score.dataset) ?? [];
    arr.push(score);
    if (arr.length > 100) arr.shift();
    this.historyByDataset.set(score.dataset, arr);
  }

  history(dataset: string): DataQualityScore[] {
    return this.historyByDataset.get(dataset) ?? [];
  }
}
