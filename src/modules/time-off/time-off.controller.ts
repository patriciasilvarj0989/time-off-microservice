import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  ApproveTimeOffDto,
  CancelTimeOffDto,
  CreateTimeOffDto,
  RejectTimeOffDto,
} from './dto/create-time-off.dto';
import { TimeOffService } from './time-off.service';

@ApiTags('time-off')
@Controller('time-off/requests')
export class TimeOffController {
  constructor(private readonly service: TimeOffService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a new time-off request' })
  @ApiHeader({ name: 'idempotency-key', required: false })
  async submit(
    @Body() dto: CreateTimeOffDto,
    @Headers('idempotency-key') idemKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { cached, request } = await this.service.submit(dto, idemKey);
    if (cached) res.setHeader('x-idempotent-replay', 'true');
    return request;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a time-off request by id' })
  get(@Param('id') id: string) {
    return this.service.getById(id);
  }

  @Get('employee/:employeeId')
  @ApiOperation({ summary: 'List time-off requests for an employee' })
  list(@Param('employeeId') employeeId: string) {
    return this.service.listForEmployee(employeeId);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve a submitted request' })
  @HttpCode(200)
  approve(@Param('id') id: string, @Body() dto: ApproveTimeOffDto) {
    return this.service.approve(id, dto);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject a submitted request' })
  @HttpCode(200)
  reject(@Param('id') id: string, @Body() dto: RejectTimeOffDto) {
    return this.service.reject(id, dto);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a request (submitted or approved)' })
  @HttpCode(200)
  cancel(@Param('id') id: string, @Body() dto: CancelTimeOffDto) {
    return this.service.cancel(id, dto);
  }
}
