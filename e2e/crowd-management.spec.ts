import { expect, test, type Page } from '@playwright/test';

const SITES_FIXTURE = [
  {
    siteId: 'SITE-AE-DXB-001',
    name: 'Dubai Mall',
    timezone: 'Asia/Dubai',
    country: 'UAE',
    city: 'Dubai',
    zones: [
      {
        zoneId: 'Z-1',
        name: 'Luxury Retail Wing',
        securityLevel: 'high',
      },
    ],
  },
];

async function setupApiMocks(
  page: Page,
  options: { failFootfall?: boolean } = {},
) {
  await page.route('**/api/auth/login', async (route) => {
    const body = route.request().postDataJSON() as {
      email?: string;
      password?: string;
    };
    if (body?.password === 'wrong-password') {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ errorMessage: 'Invalid credentials' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ token: 'e2e-deterministic-jwt' }),
    });
  });

  await page.route('**/api/sites', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(SITES_FIXTURE),
    });
  });

  await page.route('**/api/analytics/footfall', async (route) => {
    if (options.failFootfall) {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ errorMessage: 'Footfall unavailable' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        siteId: 'SITE-AE-DXB-001',
        fromUtc: 1000,
        toUtc: 2000,
        footfall: 1420,
      }),
    });
  });

  await page.route('**/api/analytics/dwell', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        siteId: 'SITE-AE-DXB-001',
        fromUtc: 1000,
        toUtc: 2000,
        avgDwellMinutes: 24.5,
        dwellRecords: 310,
      }),
    });
  });

  await page.route('**/api/analytics/occupancy', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/analytics/demographics', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.route('**/api/analytics/entry-exit', async (route) => {
    const body = route.request().postDataJSON() as {
      pageNumber?: number;
      pageSize?: number;
    };
    const pageNum = body?.pageNumber ?? 1;
    const size = body?.pageSize ?? 50;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        siteId: 'SITE-AE-DXB-001',
        totalRecords: 60,
        totalPages: 2,
        pageNumber: pageNum,
        pageSize: size,
        records: [
          {
            personId: `P-${pageNum}`,
            personName: `Visitor Page ${pageNum}`,
            zoneId: 'Z-1',
            zoneName: 'Luxury Retail Wing',
            severity: 'low',
            entryUtc: 1000,
            entryLocal: '09:15:00',
            exitUtc: pageNum === 1 ? null : 2000,
            exitLocal: pageNum === 1 ? null : '09:40:00',
            dwellMinutes: pageNum === 1 ? null : 25,
          },
        ],
      }),
    });
  });
}

test.describe('Crowd Management System E2E', () => {
  test('full authenticated flow: login, dashboard KPIs & charts, entries pagination, responsive nav, offline, logout & guard', async ({
    page,
    context,
  }) => {
    await setupApiMocks(page);

    // 1. Unauthenticated redirect to /login
    await page.goto('/dashboard');
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible();

    // 2. Negative authentication (401)
    await page.getByLabel(/email/i).fill('operator@kloudspot.com');
    await page.getByLabel(/^password$/i).fill('wrong-password');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();

    // 3. Successful login -> dashboard
    await page.getByLabel(/^password$/i).fill('valid-password');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Overview', exact: true }),
    ).toBeVisible();

    // 4. Verify all 3 KPI cards
    await expect(page.getByText('Live Occupancy')).toBeVisible();
    await expect(page.getByText("Today's Footfall")).toBeVisible();
    await expect(page.getByText('1,420')).toBeVisible();
    await expect(page.getByText('Average Dwell Time')).toBeVisible();
    await expect(page.getByText('24.5 min')).toBeVisible();

    // 5. Verify chart containers and honest empty state
    await expect(
      page.getByRole('heading', { name: 'Occupancy Timeline' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Demographics Distribution' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Demographics Trend' }),
    ).toBeVisible();

    // 6. Navigate to Crowd Entries and verify server-side pagination
    await page.getByRole('link', { name: 'Crowd Entries' }).click();
    await expect(
      page.getByRole('heading', { name: 'Crowd Entries' }),
    ).toBeVisible();
    await expect(page.getByText('Visitor Page 1')).toBeVisible();
    await expect(page.getByText('Filters')).toBeVisible();

    await page.getByRole('button', { name: /next page/i }).click();
    await expect(page.getByText('Visitor Page 2')).toBeVisible();
    await expect(page.getByText('25.0 min')).toBeVisible();

    // 7. Responsive mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /open navigation menu/i }).click();
    await expect(
      page.getByRole('dialog', { name: /mobile navigation/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /close navigation menu/i }).click();
    await page.setViewportSize({ width: 1280, height: 800 });

    // 8. Offline banner & recovery
    await context.setOffline(true);
    await expect(page.getByText(/you are currently offline/i)).toBeVisible();
    await context.setOffline(false);
    await expect(
      page.getByText(/you are currently offline/i),
    ).not.toBeVisible();

    // 9. Logout & verify protected routes cannot be accessed afterward
    await page.getByRole('button', { name: /user account menu/i }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible();

    await page.goto('/crowd-entries');
    await expect(
      page.getByRole('heading', { name: /welcome back/i }),
    ).toBeVisible();
  });

  test('isolates individual widget API failure on dashboard', async ({
    page,
  }) => {
    await setupApiMocks(page, { failFootfall: true });

    await page.goto('/login');
    await page.getByLabel(/email/i).fill('operator@kloudspot.com');
    await page.getByLabel(/^password$/i).fill('valid-password');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page.getByText(/today's footfall unavailable/i)).toBeVisible();
    await expect(page.getByText('24.5 min')).toBeVisible();
  });
});
