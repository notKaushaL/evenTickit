/** Base HTTP error serialized by the centralized error handler. */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details: unknown;

  constructor(statusCode: number, code: string, message: string, details: unknown = null) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, details: unknown = null, code = "BAD_REQUEST") {
    super(400, code, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string, details: unknown = null, code = "UNAUTHORIZED") {
    super(401, code, message, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, details: unknown = null, code = "FORBIDDEN") {
    super(403, code, message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, details: unknown = null, code = "NOT_FOUND") {
    super(404, code, message, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details: unknown = null, code = "CONFLICT") {
    super(409, code, message, details);
  }
}
