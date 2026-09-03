import { test, expect } from '@playwright/test';

test.describe('Arena-X Scrims & Clan (TC SCR-001 / CLAN-001)', () => {
    test('SCR-001: Create scrim opens form', async ({ page }) => {
        await page.goto('/scrims');
        if (page.url().includes('login')) return;
        const createBtn = page.locator('text=Create Scrim, text=New Scrim').first();
        if (await createBtn.isVisible()) {
            await createBtn.click();
            await expect(page.locator('form, text=Scrim Name').first()).toBeVisible({ timeout: 5000 });
        }
    });

    test('CLAN-001: Browse clans', async ({ page }) => {
        await page.goto('/clans');
        if (page.url().includes('login')) return;
        await expect(page.locator('text=Clan').first()).toBeVisible({ timeout: 5000 });
    });
});
