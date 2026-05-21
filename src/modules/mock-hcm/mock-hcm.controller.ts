import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

interface HcmBalance {
  employeeId: string;
  locationId: string;
  balanceType: string;
  totalBalance: number;
  source: 'WORKDAY' | 'SAP';
}

class FileTimeOffDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ example: 'ANNUAL' })
  @IsIn(['ANNUAL', 'SICK', 'UNPAID'])
  balanceType!: 'ANNUAL' | 'SICK' | 'UNPAID';

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(0.5)
  days!: number;
}

class AdjustBalanceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ example: 'ANNUAL' })
  @IsIn(['ANNUAL', 'SICK', 'UNPAID'])
  balanceType!: 'ANNUAL' | 'SICK' | 'UNPAID';

  @ApiProperty({ example: 27, description: 'New total balance after adjustment' })
  @IsNumber()
  @Min(0)
  newTotalBalance!: number;

  @ApiProperty({
    required: false,
    example: 'ANNIVERSARY_BONUS',
    description: 'Reason code for the independent change (BR-012)',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

/**
 * In-process HCM stand-in. Provides the same shapes a real Workday/SAP/Oracle
 * HCM would return, plus deterministic toggles for failure scenarios so that
 * the reliability layer can be exercised in tests.
 *
 * Mode toggles (query strings):
 *  - ?mode=delay         → adds artificial latency
 *  - ?mode=unreliable    → returns 200 with empty/garbled body (BR-003)
 *  - ?mode=partial       → returns one valid + one malformed record
 *  - ?mode=invalid-dim   → returns 400 invalid dimension
 *  - ?mode=insufficient  → returns 409 insufficient balance (for filing)
 */
@ApiTags('mock-hcm')
@Controller('mock-hcm')
export class MockHcmController {
  private readonly balances: HcmBalance[] = [
    { employeeId: 'emp-001', locationId: 'loc-001', balanceType: 'ANNUAL', totalBalance: 25, source: 'WORKDAY' },
    { employeeId: 'emp-001', locationId: 'loc-001', balanceType: 'SICK', totalBalance: 10, source: 'WORKDAY' },
    { employeeId: 'emp-002', locationId: 'loc-001', balanceType: 'ANNUAL', totalBalance: 18, source: 'WORKDAY' },
    { employeeId: 'emp-003', locationId: 'loc-002', balanceType: 'ANNUAL', totalBalance: 22, source: 'SAP' },
  ];

  @Get('balances')
  @ApiOperation({
    summary:
      'List balances (supports ?mode=delay|unreliable|partial|invalid-dim for failure simulation)',
  })
  async all(
    @Query('employeeId') employeeId?: string,
    @Query('mode') mode?: string,
  ): Promise<unknown> {
    if (mode === 'delay') await new Promise((r) => setTimeout(r, 150));
    if (mode === 'invalid-dim') {
      throw new BadRequestException('HCM rejected dimension');
    }
    if (mode === 'unreliable') {
      // BR-003: HCM returns 200 but with empty/garbled payload
      return [];
    }
    const filtered = employeeId
      ? this.balances.filter((b) => b.employeeId === employeeId)
      : this.balances.slice();
    if (mode === 'partial') {
      return [
        ...filtered,
        { employeeId: 'broken', balanceType: 'ANNUAL', source: 'WORKDAY' },
      ];
    }
    return filtered;
  }

  @Get('balances/:employeeId')
  @ApiOperation({ summary: 'Get balances for one employee from mock HCM' })
  byEmployee(@Param('employeeId') employeeId: string): HcmBalance[] {
    return this.balances.filter((b) => b.employeeId === employeeId);
  }

  @Post('time-off/file')
  @ApiOperation({
    summary:
      'Simulate filing a time-off with HCM. ?mode=insufficient|invalid-dim for failure paths',
  })
  @HttpCode(200)
  file(@Body() body: FileTimeOffDto, @Query('mode') mode?: string) {
    if (mode === 'invalid-dim') {
      throw new BadRequestException('HCM: invalid dimension');
    }
    const bal = this.balances.find(
      (b) =>
        b.employeeId === body.employeeId &&
        b.locationId === body.locationId &&
        b.balanceType === body.balanceType,
    );
    if (!bal) {
      throw new BadRequestException(
        `HCM: unknown employee/location/type ${body.employeeId}/${body.locationId}/${body.balanceType}`,
      );
    }
    if (mode === 'insufficient' || bal.totalBalance < body.days) {
      return {
        ok: false,
        reason: 'insufficient-balance',
        available: bal.totalBalance,
        requested: body.days,
      };
    }
    bal.totalBalance = Math.round((bal.totalBalance - body.days) * 100) / 100;
    return { ok: true, remaining: bal.totalBalance, source: bal.source };
  }

  @Post('admin/adjust')
  @ApiOperation({
    summary:
      'BR-012: simulate an independent HCM-side balance adjustment (anniversary bonus, yearly refresh, manual correction)',
  })
  @HttpCode(200)
  adjust(@Body() body: AdjustBalanceDto) {
    const bal = this.balances.find(
      (b) =>
        b.employeeId === body.employeeId &&
        b.locationId === body.locationId &&
        b.balanceType === body.balanceType,
    );
    if (!bal) {
      const next: HcmBalance = {
        employeeId: body.employeeId,
        locationId: body.locationId,
        balanceType: body.balanceType,
        totalBalance: body.newTotalBalance,
        source: 'WORKDAY',
      };
      this.balances.push(next);
      return { created: true, balance: next, reason: body.reason ?? 'manual' };
    }
    bal.totalBalance = body.newTotalBalance;
    return { updated: true, balance: bal, reason: body.reason ?? 'manual' };
  }

  @Get('health')
  @ApiOperation({ summary: 'Mock HCM health' })
  health() {
    return { status: 'ok', system: 'mock-hcm', now: new Date().toISOString() };
  }
}
