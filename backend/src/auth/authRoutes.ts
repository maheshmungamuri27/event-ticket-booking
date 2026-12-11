import { Router } from 'express';
import { NotFoundError } from '../errors.js';
import { authenticate, currentUser } from '../http/middleware.js';
import type { AuthService } from './authService.js';

export function authRoutes(authService: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const user = await authService.register(req.body);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    res.json(await authService.login(req.body));
  });

  router.get('/me', authenticate(authService), (req, res) => {
    const user = authService.findUser(currentUser(req).userId);
    if (!user) throw new NotFoundError('User no longer exists');
    res.json({ user });
  });

  return router;
}
