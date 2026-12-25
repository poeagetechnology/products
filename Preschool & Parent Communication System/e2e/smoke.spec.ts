import { test, expect } from '@playwright/test';

test('loads Poeage LittleSteps360 dashboard and navigates core portals', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText('Preschool Operations Dashboard')).toBeVisible();

  await page.getByRole('link', { name: 'Child Directory' }).click();
  await expect(page).toHaveURL(/\/children/);
  await expect(page.getByRole('heading', { name: 'Child Directory' })).toBeVisible();

  await page.getByRole('link', { name: 'Parent Portal' }).click();
  await expect(page).toHaveURL(/\/portal\/parent/);
  await expect(page.getByText("Today's Little Moments")).toBeVisible();

  await page.getByRole('link', { name: 'System Settings' }).click();
  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByText('Backup, Restore & Reset Demo Data')).toBeVisible();
});
