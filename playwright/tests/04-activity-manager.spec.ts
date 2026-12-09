import { test, expect } from '@playwright/test';

test.describe('04. Activity Manager Sidebar E2E', () => {
  const suffix = Date.now().toString().slice(-5);
  const actUsername = `e2e.act.mgr.${suffix}`;
  const mainTitle = `E2E Sunrise Yoga ${suffix}`;
  const updatedTitle = `E2E Sunrise Yoga Updated ${suffix}`;
  const deleteTitle = `E2E Temp Activity ${suffix}`;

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
        username: actUsername,
        password: 'Admin@123',
        fullName: `Activity Manager E2E ${suffix}`,
        email: `${actUsername}@cruise.vn`,
        role: 'ACTIVITY_MANAGER',
        active: true,
      },
    });
    expect(createRes.ok()).toBeTruthy();
  });

  test('logs in once and tests full activity lifecycle on a single tab', async ({ page }) => {
    test.setTimeout(120_000);

    await test.step('0. Đăng nhập ACTIVITY_MANAGER', async () => {
      await page.goto('/login');
      await page.locator('input[placeholder*="admin"], #username-input').first().fill(actUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/activities$/);
      await expect(page.getByRole('heading', { name: /Quản Lý Hoạt Động & Tour Trên Bờ/i })).toBeVisible();
    });

    const createActivityViaModal = async (
      title: string,
      opts?: { location?: string; dayNumber?: string; date?: string; startTime?: string; endTime?: string }
    ) => {
      await page.getByRole('button', { name: /Tạo Hoạt Động Mới/i }).click();
      const modal = page.getByRole('dialog');
      await modal.locator('#activity-form-title').fill(title);
      await modal.locator('#activity-form-category').selectOption('Wellness & Sức Khỏe');
      await modal.locator('#activity-form-location').fill(opts?.location ?? `Boong Tàu ${suffix}`);
      await modal.locator('#activity-form-day-number').fill(opts?.dayNumber ?? '1');
      await modal.locator('#activity-form-date').fill(opts?.date ?? '2026-12-20');
      await modal.locator('#activity-form-start-time').fill(opts?.startTime ?? '07:00');
      await modal.locator('#activity-form-end-time').fill(opts?.endTime ?? '08:30');
      await modal.locator('#activity-form-capacity').fill('40');
      await modal.locator('#activity-form-desc').fill('Buổi tập yoga buổi sáng trên boong tàu');
      await modal.getByRole('button', { name: /^Tạo Mới$/i }).click();
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    };

    await test.step('1. Tạo hoạt động chính & hoạt động tạm để test Xóa', async () => {
      await createActivityViaModal(mainTitle);
      await createActivityViaModal(deleteTitle, {
        location: `Phòng Gala ${suffix}`,
        dayNumber: '2',
        date: '2026-12-21',
        startTime: '14:00',
        endTime: '15:30',
      });

      const deleteCard = page.locator('div.bg-white.rounded-2xl').filter({ hasText: deleteTitle }).first();
      page.once('dialog', (dialog) => dialog.accept());
      await deleteCard.getByTitle('Xóa hoạt động').click();
      await expect(page.getByRole('heading', { name: deleteTitle })).toHaveCount(0);
    });

    await test.step('2. Tìm kiếm, lọc thể loại & sửa thông tin hoạt động', async () => {
      const searchInput = page.locator('#filter-keyword-input');
      await searchInput.fill(mainTitle);
      await expect(page.getByRole('heading', { name: mainTitle })).toBeVisible();
      await searchInput.clear();

      await page.getByRole('button', { name: 'Wellness & Sức Khỏe', exact: true }).click();
      await expect(page.getByRole('heading', { name: mainTitle })).toBeVisible();
      await page.getByRole('button', { name: 'Tất Cả Thể Loại', exact: true }).click();

      const mainCard = page.locator('div.bg-white.rounded-2xl').filter({ hasText: mainTitle }).first();
      await mainCard.getByRole('button', { name: /^Sửa$/i }).click();
      const editModal = page.getByRole('dialog');
      await editModal.locator('#activity-form-title').fill(updatedTitle);
      await editModal.getByRole('button', { name: /^Cập Nhật$/i }).click();
      await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
    });

    await test.step('3. Chuyển trạng thái, xem chi tiết & mở màn hình Điểm danh', async () => {
      const updatedCard = page.locator('div.bg-white.rounded-2xl').filter({ hasText: updatedTitle }).first();

      // Transition SCHEDULED -> IN_PROGRESS
      await updatedCard.getByTitle('Bấm để đổi trạng thái').click();
      const statusModal = page.getByRole('dialog');
      await statusModal.locator('input[name="targetStatus"][value="IN_PROGRESS"]').check();
      await statusModal.getByRole('button', { name: /Xác nhận chuyển đổi/i }).click();

      // Open detail page and return
      await updatedCard.getByRole('link', { name: /Chi tiết/i }).click();
      await expect(page).toHaveURL(/\/activities\/\d+$/);
      await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(/\/activities$/);

      // Open attendance page and return
      const cardAfterBack = page.locator('div.bg-white.rounded-2xl').filter({ hasText: updatedTitle }).first();
      await cardAfterBack.getByRole('link', { name: /Điểm danh/i }).click();
      await expect(page).toHaveURL(/\/activities\/\d+\/attendance$/);
      await expect(page.getByRole('heading', { name: /Điểm Danh & Quét Vé Hoạt Động/i })).toBeVisible();
      await page.getByTitle('Quay lại danh sách hoạt động').click();
      await expect(page).toHaveURL(/\/activities$/);
    });
  });
});
