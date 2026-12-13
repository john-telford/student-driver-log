'use server';

import { refresh } from 'next/cache';
import { auth, signOut } from '@/auth';
import { actionIp, securityEvent } from '@/lib/security-event';
import { deleteAccount } from '@/services/accounts';
import { setFamilyUsage } from '@/services/usage-data';

export type DeleteAccountState = { error: string } | undefined;

export async function deleteAccountAction(
  _prev: DeleteAccountState,
  formData: FormData
): Promise<DeleteAccountState> {
  const session = await auth();
  if (!session?.user?.id || session.user.userType !== 'parent') {
    // The form is only shown to parents, so a signed-in student here means a
    // hand-crafted action call.
    if (session?.user?.id) {
      securityEvent('web.forbidden', { surface: 'web', ip: await actionIp(), userId: Number(session.user.id), outcome: 'delete_account' });
    }
    return { error: 'Not authorized.' };
  }

  const confirm = formData.get('confirm') as string;
  if (confirm !== 'DELETE') {
    return { error: 'Type DELETE exactly to confirm.' };
  }

  const parentId = Number(session.user.id);
  // Deletes the parent, every student account, and every trip in the family.
  await deleteAccount({ userId: parentId, userType: 'parent' });
  securityEvent('account.deleted', { surface: 'web', ip: await actionIp(), userId: parentId });

  // signOut redirects — throws NEXT_REDIRECT, which propagates normally.
  await signOut({ redirectTo: '/register' });
}

// The family usage-data choice, from the Settings switch and from the
// once-only notice shown to parents who signed up before it existed
// (E04-REQ-09, E04-REQ-28). `choice` is 'on' or 'off'; either one also records
// that the parent has seen the notice, which is what lets the family share.
export async function setUsageDataAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const userId = Number(session.user.id);
  if (session.user.userType !== 'parent') {
    // Only parents see the switch or the notice.
    securityEvent('web.forbidden', { surface: 'web', ip: await actionIp(), userId, outcome: 'usage_data' });
    return;
  }

  const choice = formData.get('choice');
  if (choice !== 'on' && choice !== 'off') return;

  await setFamilyUsage(userId, { enabled: choice === 'on', noticeSeen: true });
  securityEvent('usage_data.changed', { surface: 'web', ip: await actionIp(), userId, outcome: choice });
  // Rerun the current page so the notice closes and the switch shows the new state.
  refresh();
}
