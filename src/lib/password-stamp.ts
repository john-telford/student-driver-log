import { createHash } from 'crypto';

// A short fingerprint of a user's stored password hash, carried in the web
// session and in API tokens. Every authenticated request compares it with the
// current hash's fingerprint, so changing the password (a reset) ends every
// session and token issued before it, and deleting the account ends them too.
//
// A plain SHA-256 is enough: the input is already a salted bcrypt hash, the
// session cookie is encrypted, and the API token is only ever held by the
// account's own client.
export function passwordStamp(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 16);
}
