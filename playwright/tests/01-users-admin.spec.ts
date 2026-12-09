import { test, expect } from '@playwright/test';

test.describe('01. Admin Users Management E2E', () => {
  const suffix = Date.now().toString().slice(-5);
  const roleAccounts = [
    { role: 'PASSENGER', username: `e2e.pax.${suffix}`, fullName: `Passenger Test ${suffix}` },
    { role: 'ITINERARY_COORDINATOR', username: `e2e.coord.${suffix}`, fullName: `Coord Test ${suffix}` },
    { role: 'ACTIVITY_MANAGER', username: `e2e.act.${suffix}`, fullName: `Activity Test ${suffix}` },
    { role: 'SHORE_EXCURSION_MANAGER', username: `e2e.exc.${suffix}`, fullName: `Excursion Test ${suffix}` },
    { role: 'POS_STAFF', username: `e2e.pos.${suffix}`, fullName: `POS Test ${suffix}` },
    { role: 'FINANCE_FRONT_DESK', username: `e2e.fin.${suffix}`, fullName: `Finance Test ${suffix}` },
    { role: 'OPERATIONS_MANAGER', username: `e2e.ops.${suffix}`, fullName: `Ops Test ${suffix}` },
  ] as const;
  const opsUsername = `e2e.ops.${suffix}`;
  const coordUsername = `e2e.coord.${suffix}`;
  const deleteUsername = `e2e.del.${suffix}`;

  test('admin creates 7 role accounts, tests CRUD buttons, and verifies role redirects on 1 tab', async ({
    page,
  }) => {
    test.setTimeout(120_000);

    await test.step('1. Đăng nhập admin & tạo 7 tài khoản theo đủ các role', async () => {
      await page.goto('/login');
      await page.locator('input[placeholder*="admin"], #username-input').first().fill('admin');
      await page.locator('#password-input').fill('admin123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).not.toHaveURL(/\/login$/);

      await page.goto('/users');
      await expect(page.getByRole('heading', { name: /Quản lý Người dùng/i })).toBeVisible();

      for (const acc of roleAccounts) {
        await page.getByRole('button', { name: /Thêm người dùng/i }).click();
        await page.getByLabel(/Tên đăng nhập/i).fill(acc.username);
        await page.getByLabel(/Mật khẩu/i).fill('Admin@123');
        await page.getByLabel(/Họ và tên/i).fill(acc.fullName);
        await page.getByLabel(/Email/i).fill(`${acc.username}@cruise.vn`);
        await page.locator('#role').selectOption(acc.role);
        await page.getByRole('button', { name: /Tạo người dùng/i }).click();
        await expect(page.getByText(acc.username, { exact: true })).toBeVisible();
      }

      // Temporary account specifically for testing Delete
      await page.getByRole('button', { name: /Thêm người dùng/i }).click();
      await page.getByLabel(/Tên đăng nhập/i).fill(deleteUsername);
      await page.getByLabel(/Mật khẩu/i).fill('Admin@123');
      await page.getByLabel(/Họ và tên/i).fill(`Delete Test ${suffix}`);
      await page.getByLabel(/Email/i).fill(`${deleteUsername}@cruise.vn`);
      await page.locator('#role').selectOption('OPERATIONS_MANAGER');
      await page.getByRole('button', { name: /Tạo người dùng/i }).click();
      await expect(page.getByText(deleteUsername, { exact: true })).toBeVisible();
    });

    await test.step('2. Kiểm tra Tìm kiếm, Xem, Sửa, Bật/Tắt & Xóa tài khoản', async () => {
      const searchInput = page.locator('input[placeholder*="Tìm" i]').first();
      await searchInput.fill(opsUsername);
      await expect(page.getByText(opsUsername, { exact: true })).toBeVisible();
      await searchInput.clear();

      await page.getByRole('link', { name: new RegExp(`Xem chi tiết Ops Test ${suffix}`, 'i') }).click();
      await expect(page).toHaveURL(/\/users\/\d+/);
      await page.goBack();
      await expect(page).toHaveURL(/\/users$/);

      await page.getByRole('button', { name: new RegExp(`Chỉnh sửa Ops Test ${suffix}`, 'i') }).click();
      await page.getByLabel(/Họ và tên/i).fill(`Ops Updated ${suffix}`);
      await page.getByRole('button', { name: /Lưu|Cập nhật/i }).click();
      await expect(page.getByText(`Ops Updated ${suffix}`)).toBeVisible();

      await page.getByRole('button', { name: new RegExp(`Vô hiệu hóa Ops Updated ${suffix}`, 'i') }).click();
      await page.getByRole('button', { name: /^Vô hiệu hóa$/i }).click();
      await expect(page.getByRole('button', { name: new RegExp(`Kích hoạt Ops Updated ${suffix}`, 'i') })).toBeVisible();

      await page.getByRole('button', { name: new RegExp(`Kích hoạt Ops Updated ${suffix}`, 'i') }).click();
      await page.getByRole('button', { name: /^Kích hoạt$/i }).click();

      const deleteFullName = `Delete Test ${suffix}`;
      await page.getByRole('button', { name: new RegExp(`Xóa ${deleteFullName}`, 'i') }).click();
      await page.getByRole('button', { name: /Xóa vĩnh viễn/i }).click();
      await expect(page.getByText(deleteFullName)).toHaveCount(0);
    });

    await test.step('3. Kiểm tra đăng nhập & phân quyền OPERATIONS_MANAGER vừa tạo', async () => {
      await page.getByRole('button', { name: /Đăng xuất/i }).click();
      await expect(page).toHaveURL(/\/login$/);

      await page.locator('input[placeholder*="admin"], #username-input').first().fill(opsUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/$/);

      await page.goto('/voyage');
      await expect(page).toHaveURL(/\/voyage$/);

      await page.goto('/users');
      await expect(page).toHaveURL(/\/(forbidden|)$/);
    });

    await test.step('4. Kiểm tra đăng nhập & phân quyền ITINERARY_COORDINATOR vừa tạo', async () => {
      await page.getByRole('button', { name: /Đăng xuất/i }).click();
      await expect(page).toHaveURL(/\/login$/);

      await page.locator('input[placeholder*="admin"], #username-input').first().fill(coordUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/itinerary$/);

      await page.goto('/users');
      await expect(page).toHaveURL(/\/(forbidden|itinerary)$/);
    });
  });
});
