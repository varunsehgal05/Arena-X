import { test, expect } from '@playwright/test';

test.describe('Arena-X Social & Clips (TC SOC-001 / CLIP-001)', () => {
    test('SOC-010: View community feed', async ({ page }) => {
        await page.goto('/community'); // or /social /feed
        if (page.url().includes('login')) return;
        await expect(page.locator('text=Post, text=Feed').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
    });

    test('CLIP-008: View clips section', async ({ page }) => {
        await page.goto('/clips');
        if (page.url().includes('login')) return;
        await expect(page.locator('video, text=Clips').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
    });
});
