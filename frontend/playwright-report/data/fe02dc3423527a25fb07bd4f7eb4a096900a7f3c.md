# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: scrims-clan.spec.ts >> Arena-X Scrims & Clan (TC SCR-001 / CLAN-001) >> CLAN-001: Browse clans
- Location: e2e\scrims-clan.spec.ts:14:9

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Clan').first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('text=Clan').first()

```

```yaml
- text: "SYSTEM STATUS: ACTIVE"
- img "ARENAX"
- text: "ARENAX TACTICAL COMMAND PROTOCOL v2.0.4 build_892 LATENCY: 12ms"
- link "[ ABORT SEQUENCE ]":
  - /url: /
- button "SIGN IN"
- button "REGISTER"
- text: EMAIL / USERNAME
- textbox "Enter identification"
- text: PASSWORD
- link "FORGOT?":
  - /url: /auth/forgot-password
- textbox "Enter access code"
- button
- button "INITIATE LINK"
- text: OR
- button "→] EXTERNAL AUTHORIZATION"
- alert
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Scrims & Clan (TC SCR-001 / CLAN-001)', () => {
  4  |     test('SCR-001: Create scrim opens form', async ({ page }) => {
  5  |         await page.goto('/scrims');
  6  |         if (page.url().includes('login')) return;
  7  |         const createBtn = page.locator('text=Create Scrim, text=New Scrim').first();
  8  |         if (await createBtn.isVisible()) {
  9  |             await createBtn.click();
  10 |             await expect(page.locator('form, text=Scrim Name').first()).toBeVisible({ timeout: 5000 });
  11 |         }
  12 |     });
  13 | 
  14 |     test('CLAN-001: Browse clans', async ({ page }) => {
  15 |         await page.goto('/clans');
  16 |         if (page.url().includes('login')) return;
> 17 |         await expect(page.locator('text=Clan').first()).toBeVisible({ timeout: 5000 });
     |                                                         ^ Error: expect(locator).toBeVisible() failed
  18 |     });
  19 | });
  20 | 
```