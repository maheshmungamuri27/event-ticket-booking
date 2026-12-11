import { buildContainer, type Container } from '../../src/container.js';
import { FakeClock } from './fakeClock.js';

export const NOW = '2030-01-01T10:00:00.000Z';

export interface TestContext extends Container {
  clock: FakeClock;
}

/** Fresh container backed by an isolated SQLite database and a fixed clock. */
export function createTestContext(): TestContext {
  const clock = new FakeClock(new Date(NOW));
  const container = buildContainer({
    databasePath: ':memory:',
    jwtSecret: 'test-secret',
    jwtExpiresIn: '1h',
    bcryptRounds: 4,
    clock,
  });
  return { ...container, clock };
}
