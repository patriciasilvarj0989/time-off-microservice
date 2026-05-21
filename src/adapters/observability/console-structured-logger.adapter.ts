import { Injectable } from '@nestjs/common';
import { LoggerPort, LogFields } from '../../ports/observability.ports';

@Injectable()
export class ConsoleStructuredLogger implements LoggerPort {
  log(fields: LogFields): void {
    const line = JSON.stringify({
      ts: new Date().toISOString(),
      ...fields,
    });
    // eslint-disable-next-line no-console
    console.log(line);
  }
}
