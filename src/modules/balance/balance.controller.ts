import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags, ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { BalanceService } from './balance.service';
import { CorrelationContextService } from '../../reliability/correlation.context';

class LoadBalanceDto {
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

  @ApiProperty({ example: 20 })
  @IsNumber()
  @Min(0)
  totalBalance!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sourceSystem?: string;
}

@ApiTags('balance')
@Controller('balances')
export class BalanceController {
  constructor(
    private readonly balance: BalanceService,
    private readonly correlation: CorrelationContextService,
  ) {}

  @Post('load')
  @ApiOperation({ summary: 'Load or refresh balance for an employee' })
  @ApiBody({ type: LoadBalanceDto })
  load(@Body() body: LoadBalanceDto) {
    const correlationId = this.correlation.getOrCreate().correlationId;
    return this.balance.load({ ...body, correlationId });
  }

  @Get(':employeeId/:locationId')
  @ApiOperation({
    summary: 'List balances for employee+location (BR-001, BR-010)',
  })
  byScope(
    @Param('employeeId') employeeId: string,
    @Param('locationId') locationId: string,
  ) {
    return this.balance.listForScope(employeeId, locationId);
  }

  @Get(':employeeId/:locationId/:balanceType')
  @ApiOperation({ summary: 'Get a specific balance with freshness/confidence' })
  get(
    @Param('employeeId') employeeId: string,
    @Param('locationId') locationId: string,
    @Param('balanceType') balanceType: string,
  ) {
    return this.balance.getWithFreshness(employeeId, locationId, balanceType);
  }

  @Get(':employeeId/ledger/history')
  @ApiOperation({ summary: 'List balance ledger entries' })
  ledger(
    @Param('employeeId') employeeId: string,
    @Query('limit') limit?: string,
  ) {
    return this.balance.listLedger(
      employeeId,
      limit ? Math.min(parseInt(limit, 10) || 50, 500) : 50,
    );
  }
}
