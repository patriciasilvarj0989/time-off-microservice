import { BadRequestException } from '@nestjs/common';
import { assertValidDimensions } from './dimension.validator';

describe('dimension validator (BR-009)', () => {
  it('accepts valid dimensions', () => {
    expect(() =>
      assertValidDimensions({
        employeeId: 'emp-001',
        locationId: 'loc-001',
        timeOffType: 'ANNUAL',
      }),
    ).not.toThrow();
  });

  it('rejects invalid employeeId', () => {
    expect(() =>
      assertValidDimensions({ employeeId: 'bad id!', locationId: 'loc-1' }),
    ).toThrow(BadRequestException);
  });

  it('rejects invalid timeOffType', () => {
    expect(() =>
      assertValidDimensions({
        employeeId: 'e1',
        locationId: 'l1',
        timeOffType: 'VACATION',
      }),
    ).toThrow(BadRequestException);
  });
});
