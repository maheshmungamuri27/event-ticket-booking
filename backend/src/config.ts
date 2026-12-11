export interface AppConfig {
  port: number;
  databasePath: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  corsOrigin: string | string[] | undefined;
  /** When both are set, an administrator account is created on start-up if missing. */
  admin?: { email: string; password: string };
}

const DEV_SECRET = 'dev-only-secret-change-me';

/** Reads and validates configuration from environment variables (injected for testability). */
export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const port = Number(env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a valid port number, got "${env.PORT}"`);
  }

  if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }

  if (Boolean(env.ADMIN_EMAIL) !== Boolean(env.ADMIN_PASSWORD)) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set together (ADMIN_PASSWORD or ADMIN_EMAIL is missing)');
  }

  const origins = env.CORS_ORIGIN?.split(',').map((o) => o.trim()).filter(Boolean);

  return {
    port,
    databasePath: env.DATABASE_PATH ?? './data/tickets.db',
    jwtSecret: env.JWT_SECRET ?? DEV_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '12h',
    bcryptRounds: 10,
    corsOrigin: origins && origins.length > 0 ? (origins.length === 1 ? origins[0] : origins) : undefined,
    ...(env.ADMIN_EMAIL && env.ADMIN_PASSWORD && { admin: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD } }),
  };
}
