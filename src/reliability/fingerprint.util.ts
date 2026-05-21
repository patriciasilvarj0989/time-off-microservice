import { createHash } from 'crypto';

export function fingerprint(payload: unknown): string {
  const json = JSON.stringify(payload, Object.keys(payload as object).sort());
  return createHash('sha256').update(json).digest('hex');
}

export function checksum(payload: unknown): string {
  return createHash('sha256')
    .update(typeof payload === 'string' ? payload : JSON.stringify(payload))
    .digest('hex')
    .slice(0, 16);
}
