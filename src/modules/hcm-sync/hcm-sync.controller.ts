import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { HcmSyncService } from './hcm-sync.service';

class RealtimeSyncDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeId!: string;
}

class BatchSyncDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  employeeId?: string;
}

@ApiTags('hcm-sync')
@Controller('hcm-sync')
export class HcmSyncController {
  constructor(private readonly sync: HcmSyncService) {}

  @Post('realtime')
  @ApiOperation({ summary: 'Realtime HCM sync for a single employee' })
  realtime(@Body() body: RealtimeSyncDto) {
    return this.sync.runSync('REALTIME', body.employeeId);
  }

  @Post('batch')
  @ApiOperation({
    summary: 'Batch HCM corpus sync (BR-007: drift detection)',
  })
  batch(@Body() body: BatchSyncDto) {
    return this.sync.runSync('BATCH', body.employeeId);
  }

  @Get('jobs')
  @ApiOperation({ summary: 'List HCM sync jobs' })
  list(@Query('limit') limit?: string) {
    return this.sync.listJobs(limit ? parseInt(limit, 10) || 20 : 20);
  }

  @Get('jobs/:id')
  @ApiOperation({ summary: 'Get a sync job by id' })
  get(@Param('id') id: string) {
    return this.sync.getJob(id);
  }
}
