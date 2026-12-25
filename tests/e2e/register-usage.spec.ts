import { test, expect } from '@playwright/test';

// A parent who opts out at signup stays opted out, even when the first submit
// fails: React resets the form after every submit, which would check the box
// again.
test('the usage choice survives a failed signup', async ({ page }) => {
  const usage = page.getByLabel('Share usage data for my family');

  await page.goto('/register');
  await expect(usage).toBeChecked();
  await usage.uncheck();
  await page.locator('[name="name"]').fill('Usage Parent');
  await page.locator('[name="email"]').fill(`usage-parent-${Date.now()}@example.com`);
  await page.locator('[name="password"]').fill('Football');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expect(page.getByText('That password is too common.')).toBeVisible();
  await expect(usage).not.toBeChecked();

  await page.locator('[name="name"]').fill('Usage Parent');
  await page.locator('[name="email"]').fill(`usage-parent-${Date.now()}@example.com`);
  await page.locator('[name="password"]').fill('gravel-lantern-42');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await expect(page).toHaveURL('/dashboard');

  await page.goto('/settings');
  await expect(page.getByText('Usage data is off for your family.')).toBeVisible();
});
