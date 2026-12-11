import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AuthService } from '../auth/authService.js';
import type { TokenClaims } from '../auth/types.js';
import { ForbiddenError, UnauthorizedError } from '../errors.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by {@link authenticate} on protected routes. */
      auth?: TokenClaims;
    }
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and exposes its claims as `req.auth`. */
export function authenticate(authService: AuthService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const [scheme, token] = (req.header('Authorization') ?? '').split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedError('A bearer token is required');
    }
    req.auth = authService.verifyToken(token);
    next();
  };
}

/** Must run after {@link authenticate}. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.auth?.role !== 'admin') throw new ForbiddenError('Administrator access is required');
  next();
};

/** The authenticated caller's claims; only valid on routes guarded by {@link authenticate}. */
export function currentUser(req: Request): TokenClaims {
  if (!req.auth) throw new UnauthorizedError();
  return req.auth;
}
