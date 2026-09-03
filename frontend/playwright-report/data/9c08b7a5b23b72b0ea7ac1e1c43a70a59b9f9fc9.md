# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: profile.spec.ts >> Arena-X Gamer Profile (TC PROF-001 - PROF-010) >> PROF-008: View match history
- Location: e2e\profile.spec.ts:11:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/profile", waiting until "load"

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
  3  | test.describe('Arena-X Gamer Profile (TC PROF-001 - PROF-010)', () => {
  4  |     test('PROF-001: Open profile', async ({ page }) => {
  5  |         await page.goto('/profile');
  6  |         // Basic structural check
  7  |         if (page.url().includes('login')) return; // handled properly
  8  |         await expect(page.locator('text=Profile').first()).toBeVisible({ timeout: 5000 });
  9  |     });
  10 | 
  11 |     test('PROF-008: View match history', async ({ page }) => {
> 12 |         await page.goto('/profile');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
  13 |         if (page.url().includes('login')) return;
  14 |         await expect(page.locator('text=Match').first()).toBeVisible({ timeout: 5000 });
  15 |     });
  16 | });
  17 | 
```