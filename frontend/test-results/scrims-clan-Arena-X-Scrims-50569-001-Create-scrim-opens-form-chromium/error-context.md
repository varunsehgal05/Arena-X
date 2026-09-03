# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: scrims-clan.spec.ts >> Arena-X Scrims & Clan (TC SCR-001 / CLAN-001) >> SCR-001: Create scrim opens form
- Location: e2e\scrims-clan.spec.ts:4:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/scrims", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e4]: "SYSTEM STATUS: ACTIVE"
      - generic [ref=e8]:
        - img "ARENAX" [ref=e9]
        - generic [ref=e10]: ARENAX
        - generic [ref=e11]: TACTICAL COMMAND PROTOCOL
      - generic [ref=e12]:
        - generic [ref=e13]: v2.0.4 build_892
        - generic [ref=e14]: "LATENCY: 12ms"
    - generic [ref=e15]:
      - link "[ ABORT SEQUENCE ]" [ref=e16] [cursor=pointer]:
        - /url: /
      - generic [ref=e17]:
        - generic [ref=e22]:
          - button "SIGN IN" [ref=e23] [cursor=pointer]
          - button "REGISTER" [ref=e24] [cursor=pointer]
        - generic [ref=e25]:
          - generic [ref=e26]:
            - generic [ref=e27]: EMAIL / USERNAME
            - textbox "Enter identification" [ref=e28]
          - generic [ref=e29]:
            - generic [ref=e30]:
              - generic [ref=e31]: PASSWORD
              - link "FORGOT?" [ref=e32] [cursor=pointer]:
                - /url: /auth/forgot-password
            - generic [ref=e33]:
              - textbox "Enter access code" [ref=e34]
              - button [ref=e35] [cursor=pointer]
          - button "INITIATE LINK" [ref=e39] [cursor=pointer]
        - generic [ref=e40]: OR
        - button "→] EXTERNAL AUTHORIZATION" [ref=e44] [cursor=pointer]:
          - generic [ref=e45]: →]
          - text: EXTERNAL AUTHORIZATION
  - alert [ref=e46]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Scrims & Clan (TC SCR-001 / CLAN-001)', () => {
  4  |     test('SCR-001: Create scrim opens form', async ({ page }) => {
> 5  |         await page.goto('/scrims');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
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
  17 |         await expect(page.locator('text=Clan').first()).toBeVisible({ timeout: 5000 });
  18 |     });
  19 | });
  20 | 
```