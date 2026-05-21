import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service';

@ApiTags('audit')
@Controller('audit')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get(':aggregateId')
  @ApiOperation({ summary: 'List audit events for an aggregate' })
  list(@Param('aggregateId') id: string) {
    return this.audit.listForAggregate(id);
  }
}
