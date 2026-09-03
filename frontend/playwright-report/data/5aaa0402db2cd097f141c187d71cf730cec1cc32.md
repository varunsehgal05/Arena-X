# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tournament.spec.ts >> Arena-X Tournaments (TC TOUR-001 - TOUR-012) >> TOUR-002: Open tournament details
- Location: e2e\tournament.spec.ts:9:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/tournaments", waiting until "load"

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
  3  | test.describe('Arena-X Tournaments (TC TOUR-001 - TOUR-012)', () => {
  4  |     test('TOUR-001: Open tournament page', async ({ page }) => {
  5  |         await page.goto('/tournaments');
  6  |         await expect(page.locator('text=Tournament').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
  7  |     });
  8  | 
  9  |     test('TOUR-002: Open tournament details', async ({ page }) => {
> 10 |         await page.goto('/tournaments');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
  11 |         const firstTournament = page.locator('.tournament-card, [href*="/tournament/"]').first();
  12 |         if (await firstTournament.isVisible()) {
  13 |             await firstTournament.click();
  14 |             await expect(page.locator('text=Rules').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
  15 |         }
  16 |     });
  17 | });
  18 | 
```