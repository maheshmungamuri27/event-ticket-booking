import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Clock } from '../clock.js';
import { ConflictError, UnauthorizedError } from '../errors.js';
import { parseOrThrow } from '../validation.js';
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from './authSchemas.js';
import type { Role, PublicUser, TokenClaims, UserRecord } from './types.js';
import type { UserRepository } from './userRepository.js';

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
}

const INVALID_CREDENTIALS = 'Invalid email or password';

export const toPublicUser = ({ id, name, email, role }: UserRecord): PublicUser => ({
  id,
  name,
  email,
  role,
});

/** Registration, login and JWT handling. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly config: AuthConfig,
  ) {}

  /** Public sign-up. Always creates a regular user; admins are provisioned separately. */
  async register(input: RegisterInput): Promise<PublicUser> {
    return this.createUser(input, 'user');
  }

  /** Provisions a user with an explicit role (used by seeding, never by the public API). */
  async createUser(input: RegisterInput, role: Role): Promise<PublicUser> {
    const { name, email, password } = parseOrThrow(registerSchema, input);

    if (this.users.findByEmail(email)) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_TAKEN');
    }

    const user: UserRecord = {
      id: randomUUID(),
      name,
      email,
      passwordHash: await bcrypt.hash(password, this.config.bcryptRounds),
      role,
      createdAt: this.clock.now().toISOString(),
    };
    this.users.insert(user);
    return toPublicUser(user);
  }

  async login(input: LoginInput): Promise<{ token: string; user: PublicUser }> {
    const { email, password } = parseOrThrow(loginSchema, input);

    const user = this.users.findByEmail(email);
    // Compare even when the user is missing so response time does not reveal which emails exist.
    const hash = user?.passwordHash ?? '$2a$04$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali';
    const matches = await bcrypt.compare(password, hash);
    if (!user || !matches) throw new UnauthorizedError(INVALID_CREDENTIALS);

    const claims: TokenClaims = { userId: user.id, role: user.role };
    const token = jwt.sign(claims, this.config.jwtSecret, {
      expiresIn: this.config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
    return { token, user: toPublicUser(user) };
  }

  verifyToken(token: string): TokenClaims {
    try {
      const payload = jwt.verify(token, this.config.jwtSecret) as jwt.JwtPayload;
      return { userId: payload.userId as string, role: payload.role as Role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  /** Resolves the current user from verified claims, or undefined if they no longer exist. */
  findUser(userId: string): PublicUser | undefined {
    const user = this.users.findById(userId);
    return user && toPublicUser(user);
  }
}
