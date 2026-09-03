# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: social-clips.spec.ts >> Arena-X Social & Clips (TC SOC-001 / CLIP-001) >> SOC-010: View community feed
- Location: e2e\social-clips.spec.ts:4:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/community", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - 'heading "SYSTEM 404: AREA CLEARED" [level=1] [ref=e5]'
    - paragraph [ref=e6]: The zone you are trying to deploy into does not exist. It may have been destroyed or relocated.
    - link "RETURN TO BASE" [ref=e7] [cursor=pointer]:
      - /url: /
  - alert [ref=e11]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Social & Clips (TC SOC-001 / CLIP-001)', () => {
  4  |     test('SOC-010: View community feed', async ({ page }) => {
> 5  |         await page.goto('/community'); // or /social /feed
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
  6  |         if (page.url().includes('login')) return;
  7  |         await expect(page.locator('text=Post, text=Feed').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
  8  |     });
  9  | 
  10 |     test('CLIP-008: View clips section', async ({ page }) => {
  11 |         await page.goto('/clips');
  12 |         if (page.url().includes('login')) return;
  13 |         await expect(page.locator('video, text=Clips').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
  14 |     });
  15 | });
  16 | 
```