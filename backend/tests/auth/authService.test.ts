import { beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, UnauthorizedError, ValidationError } from '../../src/errors.js';
import { createTestContext, type TestContext } from '../helpers/context.js';

const validRegistration = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  password: 'correct-horse-1',
};

describe('AuthService', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  describe('register', () => {
    it('creates a regular user and never exposes the password hash', async () => {
      const user = await ctx.authService.register(validRegistration);

      expect(user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'user' });
      expect(user.id).toEqual(expect.any(String));
      expect(user).not.toHaveProperty('passwordHash');
    });

    it('normalises the email to lower case', async () => {
      const user = await ctx.authService.register({ ...validRegistration, email: '  Asha@Example.COM ' });
      expect(user.email).toBe('asha@example.com');
    });

    it('rejects a duplicate email regardless of case', async () => {
      await ctx.authService.register(validRegistration);
      await expect(
        ctx.authService.register({ ...validRegistration, email: 'ASHA@example.com' }),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it.each([
      ['empty name', { name: '  ' }],
      ['malformed email', { email: 'not-an-email' }],
      ['short password', { password: 'short' }],
    ])('rejects %s', async (_label, override) => {
      await expect(
        ctx.authService.register({ ...validRegistration, ...override }),
      ).rejects.toBeInstanceOf(ValidationError);
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const user = await ctx.authService.register({ ...validRegistration, role: 'admin' } as never);
      expect(user.role).toBe('user');
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await ctx.authService.register(validRegistration);
    });

    it('returns a signed token that identifies the user', async () => {
      const { token, user } = await ctx.authService.login({
        email: 'asha@example.com',
        password: validRegistration.password,
      });

      const claims = ctx.authService.verifyToken(token);
      expect(claims).toEqual({ userId: user.id, role: 'user' });
    });

    it('rejects a wrong password', async () => {
      await expect(
        ctx.authService.login({ email: 'asha@example.com', password: 'wrong-password' }),
      ).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('rejects an unknown email with the same error as a wrong password', async () => {
      const unknown = await ctx.authService
        .login({ email: 'nobody@example.com', password: 'whatever-123' })
        .catch((e: Error) => e);
      const wrong = await ctx.authService
        .login({ email: 'asha@example.com', password: 'wrong-password' })
        .catch((e: Error) => e);

      expect(unknown).toBeInstanceOf(UnauthorizedError);
      expect((unknown as Error).message).toBe((wrong as Error).message);
    });
  });

  describe('verifyToken', () => {
    it('rejects a tampered token', async () => {
      await ctx.authService.register(validRegistration);
      const { token } = await ctx.authService.login({
        email: validRegistration.email,
        password: validRegistration.password,
      });
      expect(() => ctx.authService.verifyToken(`${token}x`)).toThrow(UnauthorizedError);
    });

    it('rejects garbage', () => {
      expect(() => ctx.authService.verifyToken('garbage')).toThrow(UnauthorizedError);
    });
  });
});
