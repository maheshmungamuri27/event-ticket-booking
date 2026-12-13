import { beforeEach, describe, expect, it } from 'vitest';
import { ensureAdmin, seedDemoEvents, seedDemoEventsIfEmpty } from '../../src/bootstrap.js';
import { createTestContext, type TestContext } from '../helpers/context.js';

describe('bootstrap', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  describe('ensureAdmin', () => {
    const credentials = { name: 'Admin', email: 'admin@example.com', password: 'admin-pass-1' };

    it('creates an admin who can log in', async () => {
      await ensureAdmin(ctx, credentials);
      const { user } = await ctx.authService.login(credentials);
      expect(user.role).toBe('admin');
    });

    it('is idempotent', async () => {
      await ensureAdmin(ctx, credentials);
      await expect(ensureAdmin(ctx, credentials)).resolves.toBeUndefined();
    });
  });

  describe('seedDemoEvents', () => {
    it('adds upcoming demo events across several categories', () => {
      seedDemoEvents(ctx);
      const events = ctx.eventService.listUpcoming();
      expect(events.length).toBeGreaterThanOrEqual(6);
      expect(new Set(events.map((e) => e.category)).size).toBeGreaterThanOrEqual(4);
    });

    it('does not duplicate events when run twice', () => {
      seedDemoEvents(ctx);
      const first = ctx.eventService.listUpcoming().length;
      seedDemoEvents(ctx);
      expect(ctx.eventService.listUpcoming().length).toBe(first);
    });
  });

  describe('seedDemoEventsIfEmpty', () => {
    it('populates a fresh catalogue and skips it on subsequent starts', () => {
      expect(seedDemoEventsIfEmpty(ctx)).toBe(true);
      const initialCount = ctx.eventService.listUpcoming().length;
      expect(initialCount).toBeGreaterThanOrEqual(6);

      expect(seedDemoEventsIfEmpty(ctx)).toBe(false);
      expect(ctx.eventService.listUpcoming()).toHaveLength(initialCount);
    });

    it('leaves a populated catalogue unchanged', () => {
      seedDemoEvents(ctx);
      const events = ctx.eventService.listUpcoming();

      expect(seedDemoEventsIfEmpty(ctx)).toBe(false);
      expect(ctx.eventService.listUpcoming()).toEqual(events);
    });
  });
});
