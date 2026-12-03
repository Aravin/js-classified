import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Operations that are safe to retry. Mutations are deliberately excluded from
 * the generic retry path because a failed response does not guarantee the
 * write did not commit.
 */
const READ_OPERATIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
]);

const RETRYABLE_CODES = new Set(['P1001', 'P1017']);

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 250;

/**
 * Neon suspends idle computes after ~5 minutes. The first query after a wake
 * can fail with P1001/P1017 (or a PrismaClientInitializationError) while the
 * connection is being re-established. Retrying once or twice turns that into a
 * ~500ms blip instead of a 500 response.
 */
export function isRetryablePrismaError(error: unknown, operation?: string): boolean {
  // Connection was never established — safe to retry reads and writes alike.
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }

  const code = (error as { code?: string } | null)?.code;
  const isRead = !operation || READ_OPERATIONS.has(operation);

  if (code && RETRYABLE_CODES.has(code)) {
    return isRead;
  }

  const message = error instanceof Error ? error.message : '';
  if (
    /can't reach database server|connection terminated|server has closed the connection|timed out fetching a new connection/i.test(
      message,
    )
  ) {
    return isRead;
  }

  return false;
}

function retryDelay(attempt: number): number {
  // 250ms, 500ms (+ up to 100ms jitter) — long enough to outlast a Neon wake,
  // short enough that real users never notice.
  return BASE_DELAY_MS * 2 ** (attempt - 1) + Math.floor(Math.random() * 100);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates a Prisma client that retries transient connection failures.
 *
 * Usage: `const prisma = createPrismaClient()`. The extended client is runtime
 * compatible with `PrismaClient`, so services can keep their existing types.
 */
export function createPrismaClient() {
  const prisma = new PrismaClient();

  return prisma.$extends({
    name: 'retry-transient-connection-errors',
    query: {
      $allOperations: async ({ model, operation, args, query }) => {
        let attempt = 0;

        for (;;) {
          try {
            return await query(args);
          } catch (error) {
            attempt += 1;

            if (attempt >= MAX_ATTEMPTS || !isRetryablePrismaError(error, operation)) {
              throw error;
            }

            const delay = retryDelay(attempt);
            console.warn(
              `[prisma] ${model ?? 'raw'}.${operation} failed with a transient connection error; ` +
                `retry ${attempt}/${MAX_ATTEMPTS - 1} in ${delay}ms`,
            );
            await sleep(delay);
          }
        }
      },
    },
  });
}
