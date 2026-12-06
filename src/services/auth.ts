import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db } from '@/db';
import { users, type UserType } from '@/db/schema';
import { passwordStamp } from '@/lib/password-stamp';

// Transport-agnostic credential verification. This is the single source of the
// bcrypt check — both the web (Auth.js `authorize()`) and the API
// (`POST /api/v1/auth/token`) call it, so there is no logic drift between them.
//
// Returns the caller's identity on success, or null on any failure (unknown
// email or wrong password). Never logs the password or the stored hash (NFR4).
//
// An unknown email still runs one bcrypt comparison, against a fixed hash of
// the same cost, so the response time doesn't reveal which emails have
// accounts.
const TIMING_EQUALIZER_HASH = '$2b$12$CSDzdYlnyKjDbIZwA7TFyOci.Cf2/T2TI7vX1F.SnD3TdVPKA1GKi';

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  userType: UserType;
  parentId: number | null;
  // Fingerprint of the stored password hash (lib/password-stamp).
  passwordStamp: string;
};

export async function verifyCredentials({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<AuthUser | null> {
  if (!email || !password) return null;

  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    await bcrypt.compare(password, TIMING_EQUALIZER_HASH);
    return null;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    userType: user.userType,
    parentId: user.parentId ?? null,
    passwordStamp: passwordStamp(user.passwordHash),
  };
}

// The current password stamp for a user, or null when the account no longer
// exists. Sessions and API tokens carrying a different stamp are rejected.
export async function currentPasswordStamp(userId: number): Promise<string | null> {
  if (!Number.isInteger(userId)) return null;
  const [user] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId));
  return user ? passwordStamp(user.passwordHash) : null;
}
