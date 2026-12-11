import type { Db } from './database.js';

/** Runs a block of work atomically: if it throws, every change it made is rolled back. */
export interface UnitOfWork {
  run<T>(work: () => T): T;
}

export class SqliteUnitOfWork implements UnitOfWork {
  constructor(private readonly db: Db) {}

  run<T>(work: () => T): T {
    return this.db.transaction(work)();
  }
}
