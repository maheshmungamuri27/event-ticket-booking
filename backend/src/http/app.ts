import cors from 'cors';
import express, { type Express } from 'express';
import { authRoutes } from '../auth/authRoutes.js';
import { bookingRoutes } from '../bookings/bookingRoutes.js';
import type { Container } from '../container.js';
import { eventRoutes } from '../events/eventRoutes.js';
import { errorHandler, notFoundHandler } from './errorHandler.js';

export interface AppOptions {
  /** Allowed browser origin(s); defaults to any origin, which suits local development. */
  corsOrigin?: string | string[];
}

/** Builds the Express application from an already-wired container. */
export function createApp(container: Container, options: AppOptions = {}): Express {
  const { authService, eventService, bookingService } = container;
  const app = express();

  app.use(cors({ origin: options.corsOrigin ?? true }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventRoutes(eventService, authService));
  app.use('/api', bookingRoutes(bookingService, authService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
