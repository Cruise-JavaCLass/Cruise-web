import { test, expect } from '@playwright/test';

test.describe('05. Shore Excursion Manager Sidebar E2E', () => {
  const suffix = Date.now().toString().slice(-5);
  const excUsername = `e2e.exc.mgr.${suffix}`;
  const mainTitle = `E2E Surprise Cave ${suffix}`;
  const updatedTitle = `E2E Surprise Cave Updated ${suffix}`;
  const mainCode = `E2E-EXC-${suffix}`;
  const deleteTitle = `E2E Temp Exc ${suffix}`;
  const deleteCode = `E2E-EDEL-${suffix}`;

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
        username: excUsername,
        password: 'Admin@123',
        fullName: `Excursion Manager E2E ${suffix}`,
        email: `${excUsername}@cruise.vn`,
        role: 'SHORE_EXCURSION_MANAGER',
        active: true,
      },
    });
    expect(createRes.ok()).toBeTruthy();
  });

  test('logs in once and runs all excursion manager flows on a single tab', async ({ page }) => {
    test.setTimeout(120_000);

    await test.step('0. Đăng nhập SHORE_EXCURSION_MANAGER', async () => {
      await page.goto('/login');
      await page.locator('input[placeholder*="admin"], #username-input').first().fill(excUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/excursions$/);
      await expect(page.getByRole('heading', { name: /Quản Lý Tour Trên Bờ/i })).toBeVisible();

      await expect(page.getByRole('link', { name: /Tour Trên Bờ \(Excursion\)/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Điểm Danh Tour Bờ/i })).toBeVisible();

      // Filter to the first tour so newly created excursions on that tour appear immediately
      const tourFilter = page.locator('#filter-excursion-tour');
      const firstTourOpt = tourFilter.locator('option').nth(1);
      if ((await firstTourOpt.count()) > 0) {
        const val = await firstTourOpt.getAttribute('value');
        if (val && val !== 'ALL') {
          await tourFilter.selectOption(val);
        }
      }
    });

    const createExcursionViaModal = async (title: string, code: string, date: string) => {
      await page.getByRole('button', { name: /Tạo Excursion Mới/i }).click();
      const modal = page.getByRole('dialog');
      await modal.locator('#excursion-title').fill(title);
      await modal.locator('#excursion-code').fill(code);
      await modal.locator('#excursion-description').fill(`E2E excursion description for ${code}`);
      await modal.locator('#excursion-date').fill(date);
      await modal.locator('#excursion-meeting-time').fill('08:00');
      await modal.locator('#excursion-departure-time').fill('08:30');
      await modal.locator('#excursion-return-time').fill('11:30');
      await modal.locator('#excursion-all-aboard-time').fill('12:30');
      await modal.locator('#excursion-operator').fill('Halong Heritage E2E');
      await modal.locator('#excursion-bus').fill(`XE-E2E-${suffix}`);
      await modal.locator('#excursion-capacity').fill('40');
      await modal.getByRole('button', { name: /^Tạo Excursion$/i }).click();
      await expect(page.getByText(title, { exact: true })).toBeVisible();
    };

    await test.step('1. Tạo tour bờ chính & tour tạm để test Xóa', async () => {
      await createExcursionViaModal(mainTitle, mainCode, '2026-12-20');
      await createExcursionViaModal(deleteTitle, deleteCode, '2026-12-21');

      const deleteCard = page.locator('div.bg-white.rounded-xl').filter({ hasText: deleteTitle }).first();
      page.once('dialog', (dialog) => dialog.accept());
      await deleteCard.getByTitle('Xóa tour').click();
      await expect(page.getByText(deleteTitle, { exact: true })).toHaveCount(0);
    });

    await test.step('2. Tìm kiếm, chỉnh sửa, đổi trạng thái & xem chi tiết', async () => {
      const searchInput = page.locator('#filter-excursion-keyword');
      await searchInput.fill(mainTitle);
      await expect(page.getByText(mainTitle, { exact: true })).toBeVisible();
      await searchInput.clear();

      // Edit main excursion
      const mainCard = page.locator('div.bg-white.rounded-xl').filter({ hasText: mainTitle }).first();
      await mainCard.getByTitle('Chỉnh sửa tour').click();
      const editModal = page.getByRole('dialog');
      await editModal.locator('#excursion-title').fill(updatedTitle);
      await editModal.getByRole('button', { name: /Lưu Cập Nhật/i }).click();
      await expect(page.getByText(updatedTitle, { exact: true })).toBeVisible();

      // Transition SCHEDULED -> DELAYED
      const updatedCard = page.locator('div.bg-white.rounded-xl').filter({ hasText: updatedTitle }).first();
      await updatedCard.getByTitle('Đổi trạng thái').click();
      const statusModal = page.getByRole('dialog');
      await statusModal.getByRole('button', { name: /Bị trễ giờ \(DELAYED\)/i }).click();
      await statusModal.locator('#status-reason-input').fill('E2E traffic delay at pier');
      await statusModal.getByRole('button', { name: /Xác Nhận Đổi/i }).click();
      await expect(updatedCard.getByText(/Bị trễ giờ \(DELAYED\)/i)).toBeVisible();

      // Open detail page and return
      await updatedCard.getByTitle('Xem chi tiết').click();
      await expect(page).toHaveURL(/\/excursions\/\d+$/);
      await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/excursions$/);
    });

    await test.step('3. Điểm Danh Tour Bờ (/excursion-attendance)', async () => {
      await page.getByRole('link', { name: /Điểm Danh Tour Bờ/i }).click();
      await expect(page).toHaveURL(/\/excursion-attendance$/);
      await expect(page.getByRole('heading', { name: /Điểm Danh & Kiểm Soát Tour Bờ/i })).toBeVisible();
    });
  });
});
