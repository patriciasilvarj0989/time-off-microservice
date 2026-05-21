import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface HcmBalanceRecord {
  employeeId: string;
  locationId: string;
  balanceType: string;
  totalBalance: number;
  source: string;
}

@Injectable()
export class HcmClient {
  private readonly logger = new Logger(HcmClient.name);

  constructor(private readonly config: ConfigService) {}

  async fetchBalances(employeeId?: string): Promise<HcmBalanceRecord[]> {
    return this.withRetry(async () => {
      const res = await axios.get(`${this.baseURL()}/balances`, {
        params: employeeId ? { employeeId } : undefined,
        timeout: this.timeout(),
        headers: { 'x-api-key': this.apiKey() },
      });
      return res.data as HcmBalanceRecord[];
    });
  }

  async health(): Promise<{ status: string }> {
    const res = await axios.get(`${this.baseURL()}/health`, {
      timeout: this.timeout(),
      headers: { 'x-api-key': this.apiKey() },
    });
    return res.data;
  }

  private baseURL(): string {
    return (
      process.env.HCM_BASE_URL ??
      this.config.get<string>(
        'HCM_BASE_URL',
        'http://localhost:3000/mock-hcm',
      )
    );
  }

  private apiKey(): string {
    return this.config.get<string>('HCM_API_KEY', 'mock-key');
  }

  private timeout(): number {
    return Number(this.config.get('HCM_TIMEOUT_MS', 5000));
  }

  private maxRetries(): number {
    return Number(this.config.get('HCM_MAX_RETRIES', 3));
  }

  private async withRetry<T>(op: () => Promise<T>): Promise<T> {
    const max = this.maxRetries();
    let lastErr: unknown;
    for (let attempt = 1; attempt <= max; attempt++) {
      try {
        return await op();
      } catch (err) {
        lastErr = err;
        const wait = 50 * Math.pow(2, attempt - 1);
        this.logger.warn(
          `HCM call failed (attempt ${attempt}/${max}): ${(err as Error).message}; retrying in ${wait}ms`,
        );
        await new Promise((r) => setTimeout(r, wait));
      }
    }
    throw lastErr;
  }
}
