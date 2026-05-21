import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class AppService {
  constructor(private readonly dataSource: DataSource) {}

  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      database: this.dataSource.isInitialized ? 'connected' : 'disconnected',
    };
  }

  getReadiness() {
    return {
      ready: this.dataSource.isInitialized,
      timestamp: new Date().toISOString(),
    };
  }
}
