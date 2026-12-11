import { AuthService } from './auth/authService.js';
import { UserRepository } from './auth/userRepository.js';
import { BookingRepository } from './bookings/bookingRepository.js';
import { BookingService } from './bookings/bookingService.js';
import type { Clock } from './clock.js';
import { systemClock } from './clock.js';
import { openDatabase, type Db } from './db/database.js';
import { SqliteUnitOfWork } from './db/unitOfWork.js';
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
  bookingService: BookingService;
}

/** Composition root: the only place concrete classes are wired together. */
export function buildContainer(options: ContainerOptions): Container {
  const clock = options.clock ?? systemClock;
  const db = openDatabase(options.databasePath);
  const unitOfWork = new SqliteUnitOfWork(db);

  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db);

  const authService = new AuthService(userRepository, clock, {
    jwtSecret: options.jwtSecret,
    jwtExpiresIn: options.jwtExpiresIn,
    bcryptRounds: options.bcryptRounds,
  });
  const bookingService = new BookingService(bookingRepository, eventRepository, unitOfWork, clock);
  const eventService = new EventService(eventRepository, clock, bookingService);

  return { db, clock, authService, eventService, bookingService };
}
