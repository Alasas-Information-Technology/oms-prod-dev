import { expect, test } from '@playwright/test';
import { loginToken } from './request-flow-helpers';
import type { EmployeeOverviewResponse } from '../components/oms/employees/detail/types';
import type { EmployeeProfile } from '../lib/api/employees';

const id = '2B43B145-AEF8-47BD-BEE1-280FE19BE43D';
const api = `/api/workforce/employees/${id}`;
const profile: EmployeeProfile = {
  employee: {
    id,
    employeeId: 'EMP-0289',
    fullName: 'Mariam Hassan',
    firstName: 'Mariam',
    lastName: 'Hassan',
    dateOfJoin: '2023-02-14',
    status: 'ACTIVE',
    employmentType: 'PERMANENT',
    companyName: 'DIEZ',
    currentVersionNo: 1,
  },
  extras: {
    fields: {
      position: 'Operations Specialist',
      department: 'Operations',
      businessUnit: 'Shared Services',
      workEmail: 'mariam@example.test',
      workArrangement: 'HYBRID',
    },
    lists: {},
    reviewed: [],
  },
  sections: [],
  documents: [],
  version: 1,
};
const overview: EmployeeOverviewResponse = {
  employeeId: id,
  version: { current: 1, viewing: 1, isCurrent: true },
  archived: null,
  scheduledChanges: [],
  organization: { status: 'NOT_CONNECTED' },
  approvalRoute: { status: 'NOT_CONNECTED' },
  leave: {
    status: 'OK',
    data: {
      balances: [
        { planName: 'Annual Leave', entitled: 25, used: 10, pending: 2, available: 13, unit: 'days' },
        { planName: 'Sick Leave', entitled: 15, used: 2, pending: 0, available: 13, unit: 'days' },
      ],
      upcoming: [],
    },
  },
  attendance: { status: 'NOT_CONNECTED' },
  efficiency: { status: 'NOT_CONNECTED' },
  activity: { status: 'OK', data: [] },
};

test.beforeEach(async ({ context, page, baseURL }) => {
  const token = await loginToken(process.env.E2E_ADMIN_USER, process.env.E2E_ADMIN_PASSWORD);
  await context.addCookies([{ name: 'oms_access_token', value: token, url: baseURL }]);
  await page.route(url => url.pathname === api, route => route.fulfill({ json: profile }));
  await page.route(url => url.pathname === `${api}/overview`, route => route.fulfill({ json: overview }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('places identity, leave and attendance side by side on the wide overview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/app/employees/${id}`);

  const identity = page.getByTestId('employee-detail-header');
  const leave = page.getByTestId('leave-card');
  const attendance = page.getByTestId('attendance-card');
  await expect(identity).toBeVisible();
  await expect(leave).toBeVisible();
  await expect(leave.getByRole('progressbar', { name: 'Annual Leave' })).toHaveAttribute('aria-valuetext', '13 of 25 days left');
  await expect(attendance).toBeVisible();

  const [identityBox, leaveBox, attendanceBox] = await Promise.all([
    identity.boundingBox(), leave.boundingBox(), attendance.boundingBox(),
  ]);
  if (!identityBox || !leaveBox || !attendanceBox) throw new Error('Expected visible overview cards');
  expect(leaveBox.x).toBeGreaterThanOrEqual(identityBox.x + identityBox.width);
  expect(attendanceBox.x).toBeGreaterThanOrEqual(leaveBox.x + leaveBox.width);
  expect(Math.abs(leaveBox.y - identityBox.y)).toBeLessThanOrEqual(4);
  expect(Math.abs(attendanceBox.y - leaveBox.y)).toBeLessThanOrEqual(4);
  if (process.env.E2E_EMPLOYEE_LAYOUT_CAPTURE) {
    await expect(page.getByTestId('employee-detail-header').getByText('MH', { exact: true })).toBeVisible();
    await page.screenshot({ path: '.test-output/employee-detail-desktop.png', style: 'nextjs-portal { display: none !important; }' });
  }
});

test('stacks the overview on mobile and keeps Documents reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/app/employees/${id}`);
  await expect(page.getByTestId('employee-detail-header')).toBeVisible();

  const leave = page.getByTestId('leave-card');
  const attendance = page.getByTestId('attendance-card');
  await expect(leave).toBeVisible();
  await expect(attendance).toBeVisible();
  const [leaveBox, attendanceBox] = await Promise.all([leave.boundingBox(), attendance.boundingBox()]);
  if (!leaveBox || !attendanceBox) throw new Error('Expected visible overview cards');
  expect(attendanceBox.x).toBe(leaveBox.x);
  expect(attendanceBox.y).toBeGreaterThanOrEqual(leaveBox.y + leaveBox.height);
  expect(await page.locator('#main-content').evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(390);

  if (process.env.E2E_EMPLOYEE_LAYOUT_CAPTURE) {
    await expect(page.getByTestId('employee-detail-header').getByText('MH', { exact: true })).toBeVisible();
    await page.screenshot({ path: '.test-output/employee-detail-mobile.png', style: 'nextjs-portal { display: none !important; }' });
  }
  await page.getByLabel('Profile section').selectOption('documents');
  await expect(page.getByTestId('record-tab-documents')).toBeVisible();
});

test('keeps the profile available while an overview request is retried', async ({ page }) => {
  let available = false;
  await page.route(url => url.pathname === `${api}/overview`, route => route.fulfill(
    available ? { json: overview } : { status: 503, json: { message: 'Service unavailable' } },
  ));
  await page.goto(`/app/employees/${id}`);
  await expect(page.getByTestId('employee-detail-header')).toBeVisible();
  const error = page.getByRole('alert').filter({ hasText: 'Employee activity data couldn’t load' });
  await expect(error).toBeVisible();
  available = true;
  await error.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByTestId('leave-card')).toBeVisible();
  await expect(error).toBeHidden();
});
