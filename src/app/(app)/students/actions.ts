'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { actionIp, securityEvent } from '@/lib/security-event';
import { setStudentState } from '@/services/accounts';
import { NotFoundError, ValidationError } from '@/services/errors';

export type StudentStateFormState = {
  saved?: boolean;
  errors?: {
    state?: string;
    form?: string;
  };
};

// A parent changes one of their students' state (arch-multi-state AD-7); the
// iOS app does the same through PATCH /api/v1/students/:id. Trips stay as they
// are; the requirements and the log follow the new state's rule set.
export async function changeStudentStateAction(
  _prev: StudentStateFormState | undefined,
  formData: FormData
): Promise<StudentStateFormState> {
  const session = await auth();
  if (!session?.user || session.user.userType !== 'parent') {
    if (session?.user?.id) {
      securityEvent('web.forbidden', { surface: 'web', ip: await actionIp(), userId: Number(session.user.id), outcome: 'change_student_state' });
    }
    return { errors: { form: 'Unauthorized.' } };
  }

  const parentId = Number(session.user.id);
  const studentId = Number(formData.get('studentId'));
  try {
    if (!Number.isSafeInteger(studentId) || studentId <= 0) throw new NotFoundError('Student not found.');
    await setStudentState(parentId, studentId, formData.get('state'));
  } catch (err) {
    if (err instanceof ValidationError) return { errors: err.fields ?? { form: err.message } };
    if (err instanceof NotFoundError) {
      // Another family's id, or a stale or forged one: log the probe as trips do.
      securityEvent('student.not_found', { surface: 'web', ip: await actionIp(), userId: parentId, path: `students/${formData.get('studentId')}`, outcome: 'change_state' });
      return { errors: { form: 'Student not found.' } };
    }
    throw err;
  }

  securityEvent('student.state_changed', { surface: 'web', ip: await actionIp(), userId: parentId, path: `students/${studentId}`, outcome: String(formData.get('state')) });
  revalidatePath('/students');
  revalidatePath('/dashboard');
  return { saved: true };
}
