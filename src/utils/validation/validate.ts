import { ZodError, type ZodType, type ZodTypeDef } from 'zod';
import { AppError } from './errors';

/**
 * Validates unknown input against a Zod schema and throws a structured AppError on failure.
 */
export function validateWithSchema<T>(
  schema: ZodType<T, ZodTypeDef, unknown>,
  data: unknown,
  context = 'Validation failed',
): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      const issues = error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      const firstMessage = issues[0]?.message ?? context;
      throw new AppError('VALIDATION_ERROR', `${context}: ${firstMessage}`, issues, error);
    }
    throw error;
  }
}
