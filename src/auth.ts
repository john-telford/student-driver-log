import NextAuth, { CredentialsSignin, type DefaultSession, type User } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import type { JWT } from 'next-auth/jwt';
import { currentPasswordStamp, verifyCredentials } from '@/services/auth';
import { clientIp, consumeAttempt, refundAttempt, signInKey } from '@/lib/rate-limit';
import { securityEvent } from '@/lib/security-event';

// Extend next-auth types to carry userType and parentId through the session
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      userType: string;
      parentId: number | null;
    } & DefaultSession['user'];
  }

  interface User {
    userType: string;
    parentId: number | null;
    passwordStamp?: string;
  }
}

// Thrown instead of returning null so the login action can tell "slow down"
// apart from "wrong password". Auth.js puts `code` in the redirect URL of a
// direct POST to /api/auth/callback/credentials.
export class RateLimitedSignin extends CredentialsSignin {
  code = 'rate_limited';
}

// Every website sign-in reaches this function, both through the login action's
// signIn() (which forwards the action's request headers) and through a direct
// POST to the Auth.js callback, so this is the one place that counts website
// sign-in attempts.
export async function authorizeCredentials(
  credentials: Partial<Record<'email' | 'password', unknown>>,
  request: Request
): Promise<User | null> {
  if (!credentials?.email || !credentials?.password) return null;

  // Counted before the password check (see lib/rate-limit). Without an email
  // there's no key, and verifyCredentials rejects it without a bcrypt check.
  const limitKey = signInKey('web', request.headers, credentials.email);
  if (limitKey && consumeAttempt(limitKey).limited) {
    securityEvent('signin.ratelimited', { surface: 'web', ip: clientIp(request.headers), email: credentials.email });
    throw new RateLimitedSignin();
  }

  const user = await verifyCredentials({
    email: credentials.email as string,
    password: credentials.password as string,
  });
  if (!user) {
    securityEvent('signin.failed', { surface: 'web', ip: clientIp(request.headers), email: credentials.email });
    return null;
  }
  if (limitKey) refundAttempt(limitKey);
  securityEvent('signin.succeeded', { surface: 'web', ip: clientIp(request.headers), email: credentials.email, userId: user.id });

  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    userType: user.userType,
    parentId: user.parentId,
    passwordStamp: user.passwordStamp,
  };
}

// Runs on every request that reads the session. A session is tied to the
// password it signed in with (lib/password-stamp): once the password is reset
// or the account is deleted, the stamp no longer matches and the session ends
// (returning null clears the cookie). Sessions from before this check carry no
// stamp; they adopt the current one, so a later reset ends them too.
export async function sessionJwt({ token, user }: { token: JWT; user?: User }): Promise<JWT | null> {
  if (user) {
    token.id = user.id;
    token.userType = user.userType;
    token.parentId = user.parentId;
    token.pwd = user.passwordStamp;
    return token;
  }
  const current = await currentPasswordStamp(Number(token.id));
  if (current === null) return null;
  if (token.pwd === undefined) {
    token.pwd = current;
    return token;
  }
  return token.pwd === current ? token : null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      authorize: authorizeCredentials,
    }),
  ],
  callbacks: {
    jwt: sessionJwt,
    session({ session, token }) {
      return {
        ...session,
        user: {
          ...session.user,
          id: token.id as string,
          userType: token.userType as string,
          parentId: token.parentId as number | null,
        },
      };
    },
    authorized({ auth: session, request: { nextUrl } }) {
      const isLoggedIn = !!session?.user;
      const isPublic =
        nextUrl.pathname === '/login' || nextUrl.pathname === '/register';
      if (isPublic) return true;
      return isLoggedIn;
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    maxAge: 8 * 60 * 60, // 8 hours
  },
});
