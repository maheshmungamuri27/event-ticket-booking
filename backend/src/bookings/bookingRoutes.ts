import { Router, type Request } from 'express';
import type { AuthService } from '../auth/authService.js';
import { authenticate, currentUser } from '../http/middleware.js';
import type { BookingService } from './bookingService.js';

const idOf = (req: Request): string => String(req.params.id);

/** Mounted at `/api`; owns `/events/:id/book`, `/bookings/me` and `/bookings/:id/cancel`. */
export function bookingRoutes(bookingService: BookingService, authService: AuthService): Router {
  const router = Router();
  const requireLogin = authenticate(authService);

  router.post('/events/:id/book', requireLogin, (req, res) => {
    const booking = bookingService.book(currentUser(req).userId, idOf(req), req.body);
    res.status(201).json(booking);
  });

  router.get('/bookings/me', requireLogin, (req, res) => {
    res.json(bookingService.listForUser(currentUser(req).userId));
  });

  router.post('/bookings/:id/cancel', requireLogin, (req, res) => {
    res.json(bookingService.cancel(currentUser(req).userId, idOf(req)));
  });

  router.get('/analytics', requireLogin, (_req, res) => {
    res.json(bookingService.analytics());
  });
  router.get('/admin/analytics', requireLogin, (_req, res) => {
    res.json(bookingService.analytics());
  });

  return router;
}
