'use client';

import { useActionState } from 'react';
import type { StateCode } from '@/db/schema';
import type { StateOption } from '@/lib/states/rules';
import { changeStudentStateAction, type StudentStateFormState } from './actions';

const selectClass =
  'w-full rounded border border-input px-3 py-2 text-sm text-foreground ' +
  'focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
const labelClass = 'block text-xs font-bold uppercase tracking-wider text-foreground mb-1';
const errorClass = 'mt-1 text-xs text-destructive';

// One student's state, saved on its own. React resets an action form when the
// action finishes, so the select falls back to `state`, the saved value the
// revalidated page passes in.
export default function StudentStateForm({
  studentId,
  studentName,
  state: savedState,
  stateOptions,
}: {
  studentId: number;
  studentName: string;
  state: StateCode;
  stateOptions: StateOption[];
}) {
  const [state, action, pending] = useActionState<StudentStateFormState | undefined, FormData>(
    changeStudentStateAction,
    undefined
  );
  const selectId = `studentState-${studentId}`;

  return (
    <form action={action} className="flex flex-wrap items-end gap-3" aria-label={`${studentName}'s state`}>
      <input type="hidden" name="studentId" value={studentId} />
      <div className="min-w-48 flex-1">
        <label htmlFor={selectId} className={labelClass}>State</label>
        <select id={selectId} name="state" defaultValue={savedState} className={selectClass}>
          {stateOptions.map(({ code, name }) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-primary px-5 py-2 text-xs font-bold text-primary-foreground uppercase tracking-widest hover:opacity-90 disabled:opacity-50"
      >
        {pending ? 'Saving…' : 'Save'}
      </button>
      <div className="basis-full" aria-live="polite">
        {state?.errors?.state && <p className={errorClass}>{state.errors.state}</p>}
        {state?.errors?.form && <p className={errorClass}>{state.errors.form}</p>}
        {state?.saved && !pending && <p className="text-xs text-muted-foreground">Saved.</p>}
      </div>
    </form>
  );
}
