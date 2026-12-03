import { describe, expect, it } from 'vitest';
import { Prisma } from '@prisma/client';
import { isRetryablePrismaError } from './prisma';

describe('isRetryablePrismaError', () => {
  it('retries a PrismaClientInitializationError', () => {
    const error = new Prisma.PrismaClientInitializationError(
      "Can't reach database server",
      '6.18.0',
    );

    expect(isRetryablePrismaError(error, 'create')).toBe(true);
  });

  it('retries P1001 for read operations', () => {
    expect(isRetryablePrismaError({ code: 'P1001' }, 'findUnique')).toBe(true);
    expect(isRetryablePrismaError({ code: 'P1017' }, 'findMany')).toBe(true);
  });

  it('does not retry P1001 for mutations', () => {
    expect(isRetryablePrismaError({ code: 'P1001' }, 'update')).toBe(false);
    expect(isRetryablePrismaError({ code: 'P1017' }, 'delete')).toBe(false);
  });

  it('retries connection-closed messages for reads only', () => {
    const error = new Error('Connection terminated unexpectedly');

    expect(isRetryablePrismaError(error, 'count')).toBe(true);
    expect(isRetryablePrismaError(error, 'create')).toBe(false);
  });

  it('ignores unrelated errors', () => {
    expect(isRetryablePrismaError({ code: 'P2002' }, 'findUnique')).toBe(false);
    expect(isRetryablePrismaError(new Error('Something else'), 'findMany')).toBe(false);
  });
});
