import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.js';

describe('loadConfig', () => {
  it('applies sensible development defaults', () => {
    const config = loadConfig({ NODE_ENV: 'development' });
    expect(config).toMatchObject({ port: 4000, databasePath: './data/tickets.db', bcryptRounds: 10 });
    expect(config.jwtSecret.length).toBeGreaterThan(10);
  });

  it('reads overrides from the environment', () => {
    const config = loadConfig({
      PORT: '8080',
      DATABASE_PATH: '/tmp/x.db',
      JWT_SECRET: 'a-long-enough-secret',
      JWT_EXPIRES_IN: '2h',
      CORS_ORIGIN: 'https://a.example, https://b.example',
      ADMIN_EMAIL: 'boss@example.com',
      ADMIN_PASSWORD: 'super-secret-1',
    });
    expect(config).toMatchObject({
      port: 8080,
      databasePath: '/tmp/x.db',
      jwtSecret: 'a-long-enough-secret',
      jwtExpiresIn: '2h',
      corsOrigin: ['https://a.example', 'https://b.example'],
      admin: { email: 'boss@example.com', password: 'super-secret-1' },
    });
  });

  it('refuses to start in production without a JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
  });

  it('rejects an invalid port', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/PORT/);
  });

  it('requires ADMIN_EMAIL and ADMIN_PASSWORD together', () => {
    expect(() => loadConfig({ ADMIN_EMAIL: 'boss@example.com' })).toThrow(/ADMIN_PASSWORD/);
  });
});
