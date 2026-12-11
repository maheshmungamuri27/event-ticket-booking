export type Role = 'user' | 'admin';

/** A user as stored, including the credential hash. Never leaves the service layer. */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

/** The safe, public projection of a user. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface TokenClaims {
  userId: string;
  role: Role;
}
