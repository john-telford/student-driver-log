'use server';

import { AuthError } from 'next-auth';
import { signIn } from '@/auth';
import { actionIp, securityEvent } from '@/lib/security-event';
import { registerParent } from '@/services/accounts';
import { setFamilyUsage } from '@/services/usage-data';
import { ValidationError } from '@/services/errors';

// `usageOn` hands the family usage choice back with the errors: React resets the
// form after every submit, and a parent who opted out must stay opted out.
export type RegisterState = { errors: Record<string, string>; usageOn: boolean } | undefined;

export async function registerAction(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const name = formData.get('name');
  const email = formData.get('email');
  const password = formData.get('password') ?? '';
  // The family usage notice sits on the form with its switch, checked by
  // default (E04-REQ-27). An unchecked box sends nothing, so absent means off.
  const usageOn = formData.get('usageData') === 'on';

  try {
    const created = await registerParent({ name, email, password });
    // The parent has just seen the notice on this form: record it with their
    // choice, so the family's setting is known from the start.
    await setFamilyUsage(created.id, { enabled: usageOn, noticeSeen: true });
  } catch (err) {
    if (err instanceof ValidationError) {
      if (err.fields?.email === 'An account with that email already exists.') {
        securityEvent('register', { surface: 'web', ip: await actionIp(), email, outcome: 'duplicate_email' });
      }
      return { errors: err.fields ?? { form: err.message }, usageOn };
    }
    throw err;
  }
  securityEvent('register', { surface: 'web', ip: await actionIp(), email, outcome: 'created' });

  try {
    await signIn('credentials', {
      email: String(email).trim().toLowerCase(),
      password,
      redirectTo: '/dashboard',
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { errors: { form: 'Account created but sign-in failed. Please log in.' }, usageOn };
    }
    throw error;
  }
}
