import { Router, type Request } from 'express';
import type { AuthService } from '../auth/authService.js';
import { authenticate, requireAdmin } from '../http/middleware.js';
import type { EventService } from './eventService.js';

/** Route params are always single strings in this router. */
const idOf = (req: Request): string => String(req.params.id);

export function eventRoutes(eventService: EventService, authService: AuthService): Router {
  const router = Router();
  router.use(authenticate(authService));

  router.get('/', (_req, res) => {
    res.json(eventService.listUpcoming());
  });

  // Declared before '/:id' so "search" is not captured as an event id.
  router.get('/search', (req, res) => {
    res.json(eventService.search(req.query as Record<string, string>));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(eventService.create(req.body));
  });

  router.get('/:id', (req, res) => {
    res.json(eventService.getById(idOf(req)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json(eventService.update(idOf(req), req.body));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    eventService.delete(idOf(req));
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    res.json(eventService.addSeats(idOf(req), req.body));
  });

  return router;
}
