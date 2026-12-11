import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { createTestContext, type TestContext } from './context.js';

export interface TestApi {
  ctx: TestContext;
  http: ReturnType<typeof request>;
  /** Registers (or provisions, for admins) a user and returns their bearer header. */
  signUp(name: string, role?: 'user' | 'admin'): Promise<{ id: string; auth: [string, string] }>;
}

/** An Express app wired to an isolated database, plus helpers to authenticate as test users. */
export function createTestApi(): TestApi {
  const ctx = createTestContext();
  const http = request(createApp(ctx));

  return {
    ctx,
    http,
    async signUp(name, role = 'user') {
      const email = `${name.toLowerCase()}@example.com`;
      const password = 'password-123';
      const user = await ctx.authService.createUser({ name, email, password }, role);
      const { token } = await ctx.authService.login({ email, password });
      return { id: user.id, auth: ['Authorization', `Bearer ${token}`] };
    },
  };
}
