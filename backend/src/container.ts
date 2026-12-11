import { AuthService } from './auth/authService.js';
import { UserRepository } from './auth/userRepository.js';
import type { Clock } from './clock.js';
import { systemClock } from './clock.js';
import { openDatabase, type Db } from './db/database.js';
import { EventRepository } from './events/eventRepository.js';
import { EventService } from './events/eventService.js';

export interface ContainerOptions {
  databasePath: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  clock?: Clock;
}

export interface Container {
  db: Db;
  clock: Clock;
  authService: AuthService;
  eventService: EventService;
}

/** Composition root: the only place concrete classes are wired together. */
export function buildContainer(options: ContainerOptions): Container {
  const clock = options.clock ?? systemClock;
  const db = openDatabase(options.databasePath);

  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository, clock, {
    jwtSecret: options.jwtSecret,
    jwtExpiresIn: options.jwtExpiresIn,
    bcryptRounds: options.bcryptRounds,
  });

  const eventService = new EventService(new EventRepository(db), clock);

  return { db, clock, authService, eventService };
}
