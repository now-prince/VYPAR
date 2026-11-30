export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'DUPLICATE_ENTITY'
  | 'NOT_FOUND'
  | 'REFERENTIAL_INTEGRITY'
  | 'DATABASE_ERROR'
  | 'BACKUP_INVALID'
  | 'CALCULATION_ERROR';

export interface FieldIssue {
  path: string;
  message: string;
}

/**
 * Typed application error for predictable error handling across domain, data, and UI layers.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly issues: FieldIssue[];

  constructor(code: ErrorCode, message: string, issues: FieldIssue[] = [], cause?: unknown) {
    super(message, { cause });
    this.name = 'AppError';
    this.code = code;
    this.issues = issues;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
