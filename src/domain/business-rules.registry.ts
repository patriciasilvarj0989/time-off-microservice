export interface BusinessRule {
  id: string;
  description: string;
  module: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  tests: string[];
  docs: string;
}

export const BUSINESS_RULES: ReadonlyArray<BusinessRule> = [
  {
    id: 'BR-001',
    description: 'Balance is scoped by employeeId and locationId',
    module: 'balance',
    severity: 'CRITICAL',
    tests: ['balance.service.spec.ts'],
    docs: 'docs/TRD.md#balance-integrity',
  },
  {
    id: 'BR-002',
    description: 'HCM is the source of truth for balances',
    module: 'hcm-sync',
    severity: 'CRITICAL',
    tests: ['hcm-sync.service.spec.ts'],
    docs: 'docs/TRD.md#hcm-source-of-truth',
  },
  {
    id: 'BR-003',
    description:
      'ExampleHR validates defensively because HCM errors may be unreliable',
    module: 'time-off',
    severity: 'HIGH',
    tests: ['time-off.service.spec.ts', 'time-off.e2e-spec.ts'],
    docs: 'docs/TRD.md#defensive-validation',
  },
  {
    id: 'BR-004',
    description: 'Approval must not overspend balance',
    module: 'time-off',
    severity: 'CRITICAL',
    tests: ['time-off.service.spec.ts'],
    docs: 'docs/TRD.md#balance-integrity',
  },
  {
    id: 'BR-005',
    description: 'Duplicate idempotency keys return the original result',
    module: 'reliability',
    severity: 'HIGH',
    tests: ['idempotency.service.spec.ts', 'time-off.e2e-spec.ts'],
    docs: 'docs/TRD.md#idempotency-strategy',
  },
  {
    id: 'BR-006',
    description: 'Every lifecycle transition generates an audit event',
    module: 'audit',
    severity: 'HIGH',
    tests: ['time-off.service.spec.ts'],
    docs: 'docs/TRD.md#auditability',
  },
  {
    id: 'BR-007',
    description: 'Batch HCM sync detects drift before overwriting local state',
    module: 'hcm-sync',
    severity: 'HIGH',
    tests: ['hcm-sync.service.spec.ts'],
    docs: 'docs/TRD.md#reconciliation-strategy',
  },
  {
    id: 'BR-008',
    description: 'Reconciliation exposes confidence and data quality indicators',
    module: 'reconciliation',
    severity: 'MEDIUM',
    tests: ['reconciliation.service.spec.ts'],
    docs: 'docs/TRD.md#reconciliation-strategy',
  },
  {
    id: 'BR-009',
    description: 'Invalid employee/location dimensions are rejected or flagged',
    module: 'time-off',
    severity: 'HIGH',
    tests: ['time-off.service.spec.ts'],
    docs: 'docs/TRD.md#defensive-validation',
  },
  {
    id: 'BR-010',
    description:
      'Employee balance responses expose freshness/confidence when relevant',
    module: 'balance',
    severity: 'MEDIUM',
    tests: ['balance.service.spec.ts'],
    docs: 'docs/TRD.md#freshness-and-confidence',
  },
  {
    id: 'BR-011',
    description:
      'Manager approvals must rely on valid, traceable, auditable data',
    module: 'time-off',
    severity: 'HIGH',
    tests: ['time-off-lifecycle.e2e-spec.ts'],
    docs: 'docs/TRD.md#manager-confidence',
  },
  {
    id: 'BR-012',
    description:
      'HCM-independent balance changes must be detected via realtime sync or batch reconciliation',
    module: 'reconciliation',
    severity: 'HIGH',
    tests: ['reconciliation.e2e-spec.ts'],
    docs: 'docs/TRD.md#reconciliation-strategy',
  },
];

export function findRule(id: string): BusinessRule | undefined {
  return BUSINESS_RULES.find((r) => r.id === id);
}
