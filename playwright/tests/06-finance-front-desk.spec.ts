import { test, expect } from '@playwright/test';

test.describe('06. Finance & Front Desk Sidebar E2E', () => {
  const suffix = Date.now().toString().slice(-5);
  const finUsername = `e2e.fin.mgr.${suffix}`;
  const passengerName = `E2E Passenger ${suffix}`;
  const cabinNumber = `CAB-${suffix}`;
  const initialRfid = `RFID-${suffix}`;
  const boundRfid = `RFID-CARD-${suffix}`;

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
        username: finUsername,
        password: 'Admin@123',
        fullName: `Finance Desk E2E ${suffix}`,
        email: `${finUsername}@cruise.vn`,
        role: 'FINANCE_FRONT_DESK',
        active: true,
      },
    });
    expect(createRes.ok()).toBeTruthy();
  });

  test('logs in once and runs passenger registration, RFID binding, embarkation, and billing flows on a single tab', async ({
    page,
  }) => {
    test.setTimeout(120_000);

    await test.step('0. Đăng nhập FINANCE_FRONT_DESK', async () => {
      await page.goto('/login');
      await page.locator('input[placeholder*="admin"], #username-input').first().fill(finUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/billing\/settlement$/);
      await expect(page.getByRole('heading', { name: /Tất toán & Hoá đơn/i })).toBeVisible();
    });

    await test.step('1. Hành khách & Check-in (/passengers): đăng ký hành khách & tìm kiếm', async () => {
      const passengersLink = page.getByRole('link', { name: /Hành khách & Check-in/i });
      if (!(await passengersLink.isVisible())) {
        await page.getByRole('button', { name: /Hải trình & Đón khách/i }).click();
      }
      await passengersLink.click();
      await expect(page).toHaveURL(/\/passengers$/);
      await expect(page.getByRole('heading', { name: /Danh Sách Hành Khách & Định Vị BLE/i })).toBeVisible();

      await page.getByRole('button', { name: /Đăng Ký Khách/i }).click();
      const modal = page.getByRole('dialog');
      await modal.getByLabel('Họ và tên hành khách').fill(passengerName);
      await modal.getByLabel('Email').fill(`pax.${suffix}@cruise.vn`);
      await modal.getByLabel('Số điện thoại').fill(`090${suffix}12`);
      await modal.getByLabel('Số cabin').fill(cabinNumber);
      await modal.getByLabel('Mã thẻ RFID').fill(initialRfid);
      await modal.getByLabel('Gói tour').selectOption('Premium Tour');
      await modal.getByLabel('Trạng thái đăng ký').selectOption('CONFIRMED');
      await modal.getByRole('button', { name: /Lưu Hành Khách/i }).click();

      await expect(page.getByText(passengerName, { exact: true })).toBeVisible();

      const searchBox = page.getByRole('searchbox', { name: /Tìm kiếm hành khách/i });
      await searchBox.fill(cabinNumber);
      await expect(page.getByText(passengerName, { exact: true })).toBeVisible();
      await page.getByRole('button', { name: /Xóa tìm kiếm/i }).click();
    });

    await test.step('2. Cảng Đón Khách (/embarkation): tra cứu, gán thẻ RFID & xác nhận lên tàu', async () => {
      const embarkationLink = page.getByRole('link', { name: /Cảng Đón Khách/i });
      if (!(await embarkationLink.isVisible())) {
        await page.getByRole('button', { name: /Hải trình & Đón khách/i }).click();
      }
      await embarkationLink.click();
      await expect(page).toHaveURL(/\/embarkation$/);
      await expect(page.getByRole('heading', { name: /Quầy Làm Thủ Tục Lên Tàu & Cấp Phát Thẻ RFID/i })).toBeVisible();

      await page.locator('#embarkation-keyword').fill(initialRfid);
      await page.getByRole('button', { name: /^Tìm$/i }).click();

      await expect(page.getByRole('heading', { name: passengerName })).toBeVisible();
      await expect(page.getByText(cabinNumber, { exact: true })).toBeVisible();

      // Bind new RFID tag and activate folio
      await page.getByPlaceholder(/Chạm thẻ trắng vào đầu đọc RFID/i).fill(boundRfid);
      await page.getByRole('button', { name: /Gán Mã Thẻ/i }).click();
      await expect(page.getByText('Đã kích hoạt', { exact: true })).toBeVisible();

      // Confirm boarding
      await page.locator('#embarkation-lane').selectOption('VIP-PRIORITY-LANE');
      await page.getByRole('button', { name: /XÁC NHẬN BOARDING & KÍCH HOẠT HỒ SƠ/i }).click();
      await expect(page.getByRole('button', { name: /HÀNH KHÁCH ĐÃ LÀM THỦ TỤC LÊN TÀU/i })).toBeVisible();
      await expect(page.getByText('Đã lên tàu', { exact: true })).toBeVisible();
    });

    await test.step('3. Tất toán & Hoá đơn (/billing/settlement) & Báo Cáo Doanh Thu (/reports/operational)', async () => {
      const settlementLink = page.getByRole('link', { name: /Tất toán & Hoá đơn/i });
      if (!(await settlementLink.isVisible())) {
        await page.getByRole('button', { name: /POS & Tài chính/i }).click();
      }
      await settlementLink.click();
      await expect(page).toHaveURL(/\/billing\/settlement$/);

      await page.locator('#cabin-number').fill(cabinNumber);
      await page.getByRole('button', { name: /Tải folio/i }).click();
      await expect(page.getByRole('button', { name: /Tải folio/i })).toBeEnabled();

      const reportsLink = page.getByRole('link', { name: /Báo Cáo Doanh Thu/i });
      await reportsLink.click();
      await expect(page).toHaveURL(/\/reports\/operational$/);
      await expect(page.getByRole('heading', { name: /Báo Cáo Doanh Thu & Vận Hành POS/i })).toBeVisible();
    });
  });
});
