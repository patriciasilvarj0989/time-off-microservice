export const DATA_QUALITY_PORT = Symbol('DataQualityPort');
export const DATA_CATALOG_PORT = Symbol('DataCatalogPort');
export const LINEAGE_PORT = Symbol('LineagePort');

export interface DataQualityScore {
  dataset: string;
  freshness: number;
  completeness: number;
  consistency: number;
  confidence: number;
  observedAt: string;
}

export interface DataQualityInput {
  dataset: string;
  lastUpdatedAt?: string | Date;
  completenessRatio?: number;
  driftMagnitude?: number;
}

export interface DataQualityPort {
  score(input: DataQualityInput): DataQualityScore;
  record(score: DataQualityScore): void;
  history(dataset: string): DataQualityScore[];
}

export interface DatasetMetadata {
  name: string;
  owner: string;
  sourceSystem: string;
  description: string;
  tags?: string[];
}

export interface DataCatalogPort {
  register(meta: DatasetMetadata): void;
  list(): DatasetMetadata[];
  get(name: string): DatasetMetadata | undefined;
}

export interface LineageEdge {
  from: string;
  to: string;
  via: string;
  recordedAt: string;
}

export interface LineagePort {
  record(edge: Omit<LineageEdge, 'recordedAt'>): void;
  edgesFor(node: string): LineageEdge[];
  all(): LineageEdge[];
}
