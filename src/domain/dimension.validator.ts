import { BadRequestException } from '@nestjs/common';

const ID_PATTERN = /^[A-Za-z0-9_-]{2,64}$/;

export function assertValidDimensions(input: {
  employeeId: string;
  locationId: string;
  timeOffType?: string;
}): void {
  if (!ID_PATTERN.test(input.employeeId)) {
    throw new BadRequestException(
      `BR-009: invalid employeeId "${input.employeeId}"`,
    );
  }
  if (!ID_PATTERN.test(input.locationId)) {
    throw new BadRequestException(
      `BR-009: invalid locationId "${input.locationId}"`,
    );
  }
  if (input.timeOffType && !['ANNUAL', 'SICK', 'UNPAID'].includes(input.timeOffType)) {
    throw new BadRequestException(
      `BR-009: invalid timeOffType "${input.timeOffType}"`,
    );
  }
}
