import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export const TIME_OFF_TYPES = ['ANNUAL', 'SICK', 'UNPAID'] as const;
export type TimeOffType = (typeof TIME_OFF_TYPES)[number];

export class CreateTimeOffDto {
  @ApiProperty({ example: 'emp-001' })
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty({ example: 'loc-001' })
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ enum: TIME_OFF_TYPES, example: 'ANNUAL' })
  @IsIn(TIME_OFF_TYPES as readonly string[])
  timeOffType!: TimeOffType;

  @ApiProperty({ example: '2026-06-01' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ example: '2026-06-05' })
  @IsDateString()
  endDate!: string;

  @ApiProperty({ example: 'user-123' })
  @IsString()
  @IsNotEmpty()
  requestedBy!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ApproveTimeOffDto {
  @ApiProperty({ example: 'manager-007' })
  @IsString()
  @IsNotEmpty()
  approvedBy!: string;
}

export class RejectTimeOffDto {
  @ApiProperty({ example: 'manager-007' })
  @IsString()
  @IsNotEmpty()
  rejectedBy!: string;

  @ApiProperty({ example: 'Coverage gap during launch week' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class CancelTimeOffDto {
  @ApiProperty({ example: 'user-123' })
  @IsString()
  @IsNotEmpty()
  cancelledBy!: string;
}
