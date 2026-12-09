import { test, expect } from '@playwright/test';

test.describe('Operations Manager Sidebar E2E', () => {
  const suffix = Date.now().toString().slice(-5);
  const opsUsername = `e2e.ops.mgr.${suffix}`;
  const voyageNumber = `VOY-E2E-${suffix}`;
  const shipIdentifier = `SHIP-E2E-${suffix}`;
  const itineraryTitle = `E2E Ha Long Maritime ${suffix}`;

  test.beforeAll(async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: { usernameOrEmail: 'admin', password: 'admin123' },
    });
    expect(loginRes.ok()).toBeTruthy();
    const loginBody = await loginRes.json();
    const token = loginBody?.data?.accessToken || loginBody?.data?.token;
    expect(token).toBeTruthy();

    const createRes = await request.post('/api/auth/users', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        username: opsUsername,
        password: 'Admin@123',
        fullName: `Ops Manager E2E ${suffix}`,
        email: `${opsUsername}@cruise.vn`,
        role: 'OPERATIONS_MANAGER',
        active: true,
      },
    });
    expect(createRes.ok()).toBeTruthy();
  });

  test('logs in once and runs all 3 sidebar flows on a single tab', async ({ page }) => {
    test.setTimeout(120_000);

    await test.step('0. Đăng nhập OPERATIONS_MANAGER', async () => {
      await page.goto('/login');
      await page.locator('input[placeholder*="admin"], #username-input').first().fill(opsUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/$/);

      await expect(page.getByRole('link', { name: /Dashboard Tổng quan/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /Hải trình & Đón khách/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /POS & Tài chính/i })).toBeVisible();
    });

    await test.step('1. Dashboard Tổng quan (/): kiểm tra KPI & tổng quan đội tàu', async () => {
      await expect(page.getByRole('heading', { name: /Autonomous fleet/i })).toBeVisible();
      await expect(page.getByText(/passengers onboard/i)).toBeVisible();
      await expect(page.getByText(/embarkation rate/i)).toBeVisible();
    });

    await test.step('2. Vận hành Hải trình (/voyage): khởi tạo voyage, chuyển phase & đồng bộ múi giờ', async () => {
      const voyageLink = page.getByRole('link', { name: /Vận hành Hải trình/i });
      if (!(await voyageLink.isVisible())) {
        await page.getByRole('button', { name: /Hải trình & Đón khách/i }).click();
      }
      await voyageLink.click();
      await expect(page).toHaveURL(/\/voyage$/);
      await expect(page.getByRole('heading', { name: /Điều hành Vòng đời Hải trình/i })).toBeVisible();

      // Initialize new voyage state
      await page.getByRole('button', { name: /Initialize New Voyage State/i }).click();
      await page.locator('#create-voyage-number').fill(voyageNumber);
      await page.locator('#create-ship-id').fill(shipIdentifier);
      await page.locator('#create-itinerary-name').fill(itineraryTitle);
      await page.getByRole('button', { name: /Tạo Trạng thái Hải trình/i }).click();

      const voyageCard = page.locator('div.bg-white.rounded-xl').filter({ hasText: voyageNumber }).first();
      await expect(voyageCard).toBeVisible();

      // Advance phase: PLANNING -> EMBARKING
      await voyageCard.getByRole('button', { name: /Advance Phase/i }).click();
      await page.locator('#transition-target-phase').selectOption('EMBARKING');
      await page.locator('#transition-current-port').fill('Cảng Tuần Châu (Hạ Long)');
      await page.locator('#transition-reason').fill('E2E boarding gates opened');
      await page.getByRole('button', { name: /Confirm Phase Transition/i }).click();
      await expect(voyageCard.getByText('Cảng Tuần Châu (Hạ Long)')).toBeVisible();

      // Timezone Coordinator
      await voyageCard.getByRole('button', { name: /Timezone Coordinator/i }).click();
      await page.locator('#sync-port-name').fill('Cảng Tiên Sa (Đà Nẵng)');
      await page.locator('#sync-timezone').selectOption('UTC');
      await page.locator('#sync-clock-offset').fill('420');
      await page.locator('#sync-adjustment-reason').fill('E2E port clock sync');
      await page.getByRole('button', { name: /Broadcast Master Clock Timezone Shift/i }).click();
      await expect(page.getByText(/Ship master clock synchronized/i)).toBeVisible();
      await page.getByRole('button', { name: 'Close', exact: true }).click();
    });

    await test.step('3. Báo Cáo Doanh Thu (/reports/operational): lọc đa chiều & xuất báo cáo', async () => {
      const reportsLink = page.getByRole('link', { name: /Báo Cáo Doanh Thu/i });
      if (!(await reportsLink.isVisible())) {
        await page.getByRole('button', { name: /POS & Tài chính/i }).click();
      }
      await reportsLink.click();
      await expect(page).toHaveURL(/\/reports\/operational$/);
      await expect(page.getByRole('heading', { name: /Báo Cáo Doanh Thu & Vận Hành POS/i })).toBeVisible();

      await page.locator('#report-filter-dimension').selectOption('PAYMENT_METHOD');
      await page.locator('#report-filter-payment').selectOption('CABIN_FOLIO');
      await page.locator('#report-filter-dimension').selectOption('OUTLET');
      await page.locator('#report-filter-payment').selectOption('');

      await page.getByRole('button', { name: /Xuất Báo Cáo/i }).click();
      await expect(page.getByRole('dialog', { name: /Export Jobs Tracker/i })).toBeVisible();
      await page.getByRole('button', { name: /Close drawer/i }).click();
    });
  });
});
