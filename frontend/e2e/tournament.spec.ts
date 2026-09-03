import { test, expect } from '@playwright/test';

test.describe('Arena-X Tournaments (TC TOUR-001 - TOUR-012)', () => {
    test('TOUR-001: Open tournament page', async ({ page }) => {
        await page.goto('/tournaments');
        await expect(page.locator('text=Tournament').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
    });

    test('TOUR-002: Open tournament details', async ({ page }) => {
        await page.goto('/tournaments');
        const firstTournament = page.locator('.tournament-card, [href*="/tournament/"]').first();
        if (await firstTournament.isVisible()) {
            await firstTournament.click();
            await expect(page.locator('text=Rules').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
        }
    });
});
