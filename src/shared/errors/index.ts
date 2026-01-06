export class AppError extends Error {
  readonly code: string;
  readonly cause?: Error;

  constructor(code: string, message: string, cause?: Error) {
    super(message);
    this.code = code;
    this.cause = cause;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super('NOT_FOUND', message);
  }
}

export class ProcessError extends AppError {
  constructor(message: string, cause?: Error) {
    super('PROCESS_ERROR', message, cause);
  }
}

export class GitError extends AppError {
  constructor(message: string, cause?: Error) {
    super('GIT_ERROR', message, cause);
  }
}

export class ParseError extends AppError {
  constructor(message: string, cause?: Error) {
    super('PARSE_ERROR', message, cause);
  }
}

export class DbError extends AppError {
  constructor(message: string, cause?: Error) {
    super('DB_ERROR', message, cause);
  }
}
