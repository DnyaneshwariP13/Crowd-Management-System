import { expect, test } from '@playwright/test';

const email = process.env.LIVE_SMOKE_EMAIL;
const password = process.env.LIVE_SMOKE_PASSWORD;

test.describe('Live backend smoke test (requires authorized credentials)', () => {
  test.skip(
    !email || !password,
    'LIVE_SMOKE_EMAIL and LIVE_SMOKE_PASSWORD are not configured.',
  );

  test('authenticates against live backend and loads dashboard', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill(email!);
    await page.getByLabel(/^password$/i).fill(password!);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(
      page.getByRole('heading', { name: 'Overview', exact: true }),
    ).toBeVisible({ timeout: 10_000 });
  });
});
