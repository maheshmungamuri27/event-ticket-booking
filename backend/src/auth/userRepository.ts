import type { Db } from '../db/database.js';
import type { Role, UserRecord } from './types.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

const toRecord = (row: UserRow): UserRecord => ({
  id: row.id,
  name: row.name,
  email: row.email,
  passwordHash: row.password_hash,
  role: row.role,
  createdAt: row.created_at,
});

/** Persistence for users. Knows SQL; knows nothing about HTTP or passwords. */
export class UserRepository {
  constructor(private readonly db: Db) {}

  insert(user: UserRecord): void {
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (@id, @name, @email, @passwordHash, @role, @createdAt)`,
      )
      .run(user);
  }

  findByEmail(email: string): UserRecord | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    return row && toRecord(row);
  }

  findById(id: string): UserRecord | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row && toRecord(row);
  }
}
