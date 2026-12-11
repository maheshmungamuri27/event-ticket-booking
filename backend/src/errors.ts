/**
 * Domain errors. Each carries the HTTP status and a stable machine-readable
 * code so the transport layer can translate them without knowing the domain.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(403, 'FORBIDDEN', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, 'NOT_FOUND', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code = 'CONFLICT') {
    super(409, code, message);
  }
}

/** Thrown when a booking asks for more tickets than remain (or the event is sold out). */
export class InsufficientSeatsError extends AppError {
  constructor(seatsAvailable: number) {
    super(
      400,
      'INSUFFICIENT_SEATS',
      seatsAvailable === 0
        ? 'This event is sold out'
        : `Only ${seatsAvailable} seat${seatsAvailable === 1 ? '' : 's'} available`,
    );
  }
}
