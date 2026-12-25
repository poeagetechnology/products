import { test, expect } from '@playwright/test';

test.describe('Poeage CA Practice Manager E2E', () => {
  test('opens directly into operational dashboard with seeded data', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Practice Command Centre')).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('Active Clients')).toBeVisible();
    await expect(page.getByText('Crafted By')).toBeVisible();
  });

  test('navigates across core modules and persists on refresh', async ({ page }) => {
    await page.goto('/clients');
    await expect(page.getByRole('heading', { name: 'Client Management' })).toBeVisible({ timeout: 15000 });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Client Management' })).toBeVisible();

    await page.goto('/gst');
    await expect(page.getByRole('heading', { name: 'GST Compliance Management' })).toBeVisible();

    await page.goto('/invoices');
    await expect(page.getByRole('heading', { name: /Invoices/i })).toBeVisible();

    await page.goto('/compliance');
    await expect(page.getByRole('heading', { name: /Compliance Master/i })).toBeVisible();
  });

  test('switches theme and opens global search with Ctrl+K', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Practice Command Centre')).toBeVisible({ timeout: 15000 });
    await page.getByLabel('Toggle light/dark theme').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.keyboard.press('Control+k');
    await expect(page.getByPlaceholder(/Search clients/i)).toBeVisible();
  });
});
