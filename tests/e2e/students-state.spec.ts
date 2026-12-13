import { test, expect } from '@playwright/test';

// Story 1.2, "Parents choose a student's state": a parent adds a student with
// Illinois, changes the state on the Students page, and the trips stay as
// they were while the dashboard and the report screen name the state.
test.setTimeout(90_000);

test('parent chooses a student state; trips are kept; dashboard and report name it', async ({ page }) => {
  const ts = Date.now();
  const parentEmail = `state-parent-${ts}@example.com`;
  const studentEmail = `state-student-${ts}@example.com`;
  // Must pass the password rule: not common, and free of the names below
  // ('State Parent', 'State Student') and the email local parts.
  const password = 'gravel-lantern-42';
  const today = new Date().toISOString().split('T')[0];

  // --- Register as parent ---
  await page.goto('/register');
  await page.locator('[name="name"]').fill('State Parent');
  await page.locator('[name="email"]').fill(parentEmail);
  await page.locator('[name="password"]').fill(password);
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expect(page).toHaveURL('/dashboard');

  // --- Add a student, choosing Illinois (E01-REQ-07) ---
  await page.goto('/students/new');
  await page.locator('[name="name"]').fill('State Student');
  await page.locator('[name="email"]').fill(studentEmail);
  await page.locator('[name="password"]').fill(password);
  await page.locator('select[name="state"]').selectOption('IL');
  await page.getByRole('button', { name: 'Add Student' }).click();
  await expect(page).toHaveURL('/dashboard', { timeout: 15_000 });
  // The redirect can serve a cached layout from before the student existed.
  await page.reload();

  // Write the selected_student_id cookie before logging a trip.
  const studentSelect = page.locator('select').first();
  await studentSelect.waitFor({ state: 'visible', timeout: 15_000 });
  await studentSelect.selectOption({ index: 0 });
  await page.waitForLoadState('networkidle');

  // --- Log a trip ---
  await page.goto('/trips/new');
  await page.locator('[name="tripDate"]').fill(today);
  await page.locator('[name="locationType"]').selectOption('highway');
  await page.locator('[name="weather"]').selectOption('clear');
  await page.locator('[name="daytimeMinutes"]').fill('60');
  await page.getByRole('button', { name: 'Log Trip' }).click();
  await expect(page.getByText('Trip Logged')).toBeVisible();

  await page.goto('/trips');
  await expect(page.getByRole('cell', { name: 'Highway' })).toHaveCount(1);

  // --- Students page: the student shows Illinois; save the state (E01-REQ-10) ---
  await page.getByRole('link', { name: 'Students', exact: true }).first().click();
  await expect(page).toHaveURL('/students');
  const studentCard = page.getByRole('listitem').filter({ hasText: studentEmail });
  await expect(studentCard).toContainText('State Student');
  await expect(studentCard).toContainText('Following Illinois rules.');
  const studentForm = studentCard.getByRole('form', { name: "State Student's state" });
  const stateSelect = studentForm.getByLabel('State', { exact: true });
  await expect(stateSelect).toHaveValue('IL');
  await stateSelect.selectOption('IL');
  await studentForm.getByRole('button', { name: 'Save' }).click();
  await expect(studentForm.getByText('Saved.')).toBeVisible();
  await expect(stateSelect).toHaveValue('IL');
  await expect(studentCard).toContainText('Following Illinois rules.');

  // --- The trips are the same as before ---
  await page.goto('/trips');
  await expect(page.getByRole('cell', { name: 'Highway' })).toHaveCount(1);

  // --- Dashboard and report screen name the state (E01-REQ-11) ---
  await page.goto('/dashboard');
  await expect(page.getByText('Illinois requirements')).toBeVisible();

  await page.goto('/report');
  await expect(page.getByRole('heading', { name: 'Driving Log Report' })).toBeVisible();
  await expect(page.getByText('Illinois', { exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Highway' })).toBeVisible();
});
