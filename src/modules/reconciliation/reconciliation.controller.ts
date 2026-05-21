import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ReconciliationService } from './reconciliation.service';

class ReconcileDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ example: 'ANNUAL' })
  @IsString()
  @IsNotEmpty()
  balanceType!: string;

  @ApiProperty({ enum: ['SCHEDULED', 'MANUAL', 'ALERT'], required: false })
  @IsOptional()
  @IsIn(['SCHEDULED', 'MANUAL', 'ALERT'])
  trigger?: 'SCHEDULED' | 'MANUAL' | 'ALERT';
}

@ApiTags('reconciliation')
@Controller('reconciliation')
export class ReconciliationController {
  constructor(private readonly service: ReconciliationService) {}

  @Post('run')
  @ApiOperation({ summary: 'Run a reconciliation against HCM' })
  run(@Body() body: ReconcileDto) {
    return this.service.reconcile(
      body.employeeId,
      body.locationId,
      body.balanceType,
      body.trigger,
    );
  }

  @Get('jobs')
  @ApiOperation({ summary: 'List reconciliation jobs' })
  list(@Query('limit') limit?: string) {
    return this.service.listJobs(limit ? parseInt(limit, 10) || 20 : 20);
  }

  @Get('jobs/:id')
  @ApiOperation({ summary: 'Get a reconciliation job by id' })
  get(@Param('id') id: string) {
    return this.service.getJob(id);
  }
}
