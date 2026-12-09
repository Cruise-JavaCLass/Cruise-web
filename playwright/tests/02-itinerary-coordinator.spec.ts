import { test, expect } from '@playwright/test';

test.describe('Itinerary Coordinator Sidebar E2E', () => {
  const suffix = Date.now().toString().slice(-5);
  const coordUsername = `e2e.coord.itn.${suffix}`;
  const shipCode = `E2E-SHP-${suffix}`;
  const shipName = `E2E Voyager ${suffix}`;
  const updatedShipName = `E2E Voyager Updated ${suffix}`;
  const zoneCode = `DECK9-E2E-${suffix}`;
  const zoneName = `E2E Sky Lounge ${suffix}`;
  const policyName = `E2E Policy 24h ${suffix}`;
  const tourCode = `E2E-TOUR-${suffix}`;
  const tourName = `E2E Ha Long Bay Voyage ${suffix}`;
  const updatedTourName = `E2E Ha Long Bay Updated ${suffix}`;
  const deleteTourCode = `E2E-DEL-${suffix}`;
  const deleteTourName = `E2E Temp Delete Tour ${suffix}`;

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
        username: coordUsername,
        password: 'Admin@123',
        fullName: `Coord E2E ${suffix}`,
        email: `${coordUsername}@cruise.vn`,
        role: 'ITINERARY_COORDINATOR',
        active: true,
      },
    });
    expect(createRes.ok()).toBeTruthy();
  });

  test('logs in once and runs all 3 sidebar flows on a single tab', async ({ page }) => {
    test.setTimeout(120_000);
    await test.step('0. Đăng nhập ITINERARY_COORDINATOR', async () => {
      await page.goto('/login');
      await page.locator('input[placeholder*="admin"], #username-input').first().fill(coordUsername);
      await page.locator('#password-input').fill('Admin@123');
      await page.locator('button[type="submit"]').first().click();
      await expect(page).toHaveURL(/\/itinerary$/);

      await expect(page.getByRole('link', { name: /Quản lý Đội tàu/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Khu vực & Chính sách/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Hải trình & Cảng dừng/i })).toBeVisible();
    });

    await test.step('1. Quản lý Đội tàu (/ships): tạo, tìm kiếm, xem chi tiết, sửa', async () => {
      await page.getByRole('link', { name: /Quản lý Đội tàu/i }).click();
      await expect(page).toHaveURL(/\/ships$/);
      await expect(page.getByRole('heading', { name: /Quản Lý Đội Tàu Du Lịch/i })).toBeVisible();

      await page.getByRole('button', { name: /Thêm Tàu Mới/i }).click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('#name').fill(shipName);
      await dialog.locator('#code').fill(shipCode);
      await dialog.locator('#operator').fill('E2E Maritime Lines');
      await dialog.locator('#status').selectOption('ACTIVE');
      await dialog.locator('#capacity').fill('1200');
      await dialog.locator('#crewCapacity').fill('400');
      await dialog.locator('#totalCabins').fill('550');
      await dialog.locator('#totalDecks').fill('10');
      await dialog.locator('#manufacturingYear').fill('2024');
      await dialog.locator('#lengthMeters').fill('260.5');
      await dialog.locator('#beamMeters').fill('32.0');
      await dialog.locator('#draftMeters').fill('7.5');
      await dialog.getByRole('button', { name: /Thêm Tàu Du Lịch/i }).click();

      await expect(page.getByText(shipName, { exact: true })).toBeVisible();

      const searchBox = page.getByRole('searchbox', { name: /Tìm kiếm tàu du lịch/i });
      await searchBox.fill(shipCode);
      await expect(page.getByText(shipName, { exact: true })).toBeVisible();
      await searchBox.clear();

      await page.getByRole('link', { name: new RegExp(`Xem chi tiết ${shipName}`, 'i') }).click();
      await expect(page).toHaveURL(/\/ships\/\d+$/);
      await page.goBack();
      await expect(page).toHaveURL(/\/ships$/);

      await page.getByRole('button', { name: new RegExp(`Chỉnh sửa ${shipName}`, 'i') }).click();
      const editDialog = page.getByRole('dialog');
      await editDialog.locator('#name').fill(updatedShipName);
      await editDialog.getByRole('button', { name: /Lưu Thay Đổi/i }).click();
      await expect(page.getByText(updatedShipName, { exact: true })).toBeVisible();
    });

    await test.step('2. Khu vực & Chính sách (/admin/cruise-area-policies): thêm phân vùng boong & chính sách hủy', async () => {
      await page.getByRole('link', { name: /Khu vực & Chính sách/i }).click();
      await expect(page).toHaveURL(/\/admin\/cruise-area-policies$/);
      await expect(page.getByRole('heading', { name: /Quản Lý Sơ Đồ Boong Tàu & Chính Sách Vận Hành/i })).toBeVisible();

      const shipSelect = page.locator('#ship-select');
      const createdShipOption = shipSelect.locator('option', { hasText: shipCode });
      if ((await createdShipOption.count()) > 0) {
        const value = await createdShipOption.first().getAttribute('value');
        if (value) await shipSelect.selectOption(value);
      }

      const zoneForm = page.locator('form').filter({ hasText: 'Lưu Khu Vực Boong' });
      await zoneForm.locator('input[type="number"]').first().fill('9');
      await zoneForm.getByPlaceholder(/Quầy Bar Hồ Bơi/i).fill(zoneName);
      await zoneForm.getByPlaceholder(/DECK9-POOL-EAST/i).fill(zoneCode);
      await zoneForm.locator('input[type="number"]').nth(1).fill('180');
      await zoneForm.locator('select').selectOption('DINING');
      await zoneForm.getByRole('button', { name: /Lưu Khu Vực Boong/i }).click();

      await expect(page.getByText(zoneName, { exact: true })).toBeVisible();

      await page.getByRole('button', { name: /Chính Sách Hoàn Hủy/i }).click();
      const policyForm = page.locator('form').filter({ hasText: 'Lưu Chính Sách Hủy' });
      await policyForm.getByPlaceholder(/Tour Bờ Hoàn Tiền/i).fill(policyName);
      await policyForm.locator('select').selectOption('EXCURSION');
      await policyForm.locator('input[type="number"]').first().fill('48');
      await policyForm.locator('input[type="number"]').nth(1).fill('80');
      await policyForm.getByRole('button', { name: /Lưu Chính Sách Hủy/i }).click();

      await expect(page.getByText(policyName, { exact: true })).toBeVisible();
    });

    await test.step('3. Hải trình & Cảng dừng (/itinerary): tạo, xóa tạm, tìm kiếm, mở bán, sửa, xem lịch trình', async () => {
      await page.getByRole('link', { name: /Hải trình & Cảng dừng/i }).click();
      await expect(page).toHaveURL(/\/itinerary$/);
      await expect(page.getByRole('heading', { name: /Quản Lý Tour Du Lịch Du Thuyền/i })).toBeVisible();

      const fillAndSubmitTour = async (name: string, code: string) => {
        await page.getByRole('button', { name: /Tạo Hải Trình Mới/i }).click();
        const modal = page.getByRole('dialog');
        await modal.locator('#name').fill(name);
        await modal.locator('#code').fill(code);
        const shipOption = modal.locator('#shipId option', { hasText: shipCode });
        if ((await shipOption.count()) > 0) {
          const val = await shipOption.first().getAttribute('value');
          if (val) await modal.locator('#shipId').selectOption(val);
        }
        await modal.locator('#durationDays').fill('4');
        await modal.locator('#durationNights').fill('3');
        await modal.locator('#departurePort').fill('Cảng Tuần Châu (Hạ Long)');
        await modal.locator('#destinationPort').fill('Cảng Tiên Sa (Đà Nẵng)');
        await modal.locator('#startDate').fill('2026-12-20');
        await modal.locator('#endDate').fill('2026-12-23');
        await modal.locator('#maxCapacity').fill('500');
        await modal.locator('#basePrice').fill('15000000');
        await modal.locator('#status').selectOption('DRAFT');
        await modal.getByRole('button', { name: /Tạo Tour Hải Trình/i }).click();
        await expect(page.getByText(name, { exact: true })).toBeVisible();
      };

      await fillAndSubmitTour(tourName, tourCode);
      await fillAndSubmitTour(deleteTourName, deleteTourCode);

      const deleteCard = page.locator('div.bg-white.rounded-2xl').filter({ hasText: deleteTourCode }).first();
      await deleteCard.getByTitle('Xóa tour').click();
      await page.getByRole('dialog').getByRole('button', { name: /Xóa Tour/i }).click();
      await expect(page.getByText(deleteTourName, { exact: true })).toHaveCount(0);

      const searchInput = page.getByPlaceholder(/Tìm theo tên tour, mã, cảng, tàu/i);
      await searchInput.fill(tourCode);
      await expect(page.getByText(tourName, { exact: true })).toBeVisible();
      await searchInput.clear();

      const mainCard = page.locator('div.bg-white.rounded-2xl').filter({ hasText: tourCode }).first();
      await mainCard.getByTitle('Chuyển trạng thái tour').click();
      const statusModal = page.getByRole('dialog');
      await statusModal.locator('#target-status').selectOption('PUBLISHED');
      await statusModal.getByRole('button', { name: /Xác Nhận/i }).click();
      await expect(mainCard.getByText('Mở bán', { exact: true })).toBeVisible();

      await mainCard.getByTitle('Chỉnh sửa tour').click();
      const editModal = page.getByRole('dialog');
      await editModal.locator('#name').fill(updatedTourName);
      await editModal.getByRole('button', { name: /Lưu Thay Đổi/i }).click();
      await expect(page.getByText(updatedTourName, { exact: true })).toBeVisible();

      const updatedCard = page.locator('div.bg-white.rounded-2xl').filter({ hasText: tourCode }).first();
      await updatedCard.getByRole('button', { name: /Xem lịch trình hàng ngày/i }).click();
      await expect(page.getByText(/Giao diện Lịch Trình Hàng Ngày/i)).toBeVisible();
      await page.getByRole('button', { name: /Quay Lại Danh Sách Hải Trình/i }).click();
      await expect(page.getByText(updatedTourName, { exact: true })).toBeVisible();
    });
  });
});
