'use client';

import { logoutAction } from './dashboard/actions';

// Ends the Pendo session in the browser before the server action signs out,
// so the next person to sign in on this device isn't tracked as this user.
export default function SignOutForm({ children }: { children: React.ReactNode }) {
  return (
    <form action={logoutAction} onSubmit={() => window.pendo?.clearSession?.()}>
      {children}
    </form>
  );
}
