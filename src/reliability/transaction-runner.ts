import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

/**
 * SQLite serialises write transactions at the file level. When multiple
 * requests race, TypeORM's `dataSource.transaction()` issues nested BEGINs
 * on the same connection and fails with `SQLITE_ERROR: cannot start a
 * transaction within a transaction`.
 *
 * `TransactionRunner` is an in-process async mutex that queues write
 * transactions so each one runs serialised. On Postgres / MySQL the mutex
 * becomes a low-cost no-op (the underlying engine handles concurrency
 * natively); we keep it because it also gives us a single place to hook
 * retries, tracing spans, and circuit breakers later.
 */
@Injectable()
export class TransactionRunner {
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly dataSource: DataSource) {}

  run<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    const prev = this.chain;
    let release: () => void;
    const next = new Promise<void>((r) => (release = r));
    this.chain = next;
    return prev.then(async () => {
      try {
        return await this.dataSource.transaction(work);
      } finally {
        release!();
      }
    });
  }
}
