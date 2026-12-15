
import { test, expect } from '@playwright/test';

// ==========================================
// LOGIN SETUP
// ==========================================



test.beforeEach(async ({ page }) => {

  console.log('STEP 1: Opening login page');

  await page.goto('/', {
    waitUntil: 'domcontentloaded'
  });

  console.log('STEP 2: Login page loaded:', page.url());

  console.log('STEP 3: Checking environment variables');

  if (!process.env.TEST_EMAIL || !process.env.TEST_PASSWORD) {
    throw new Error('Login credentials are missing.');
  }

  console.log('STEP 4: Entering credentials');

  await page.getByLabel('Email').fill(process.env.TEST_EMAIL);

  await page.locator('#dhl-password')
    .fill(process.env.TEST_PASSWORD);

  console.log('STEP 5: Clicking Sign In');

  await page.getByRole('button', {
    name: 'Sign In',
    exact: true
  }).click();

  console.log('STEP 6: Waiting for platform selection');

  await expect(
    page.getByText('Where would you like to start?')
  ).toBeVisible({ timeout: 15000 });

  console.log('STEP 7: Selecting Discover');

  await page.getByText('Discover', {
    exact: true
  }).click();

  console.log('STEP 8: Waiting for dashboard');

  await expect(page).toHaveURL(/\/dashboard/, {
    timeout: 15000
  });

  console.log('STEP 9: Dashboard successfully loaded');

});



// ==========================================
// TEST 1: DASHBOARD PROJECT LISTING
// ==========================================

test('Dashboard displays recent projects', async ({ page }) => {

  // Verify dashboard heading
  await expect(
    page.getByRole('heading', {
      name: /Welcome back/
    })
  ).toBeVisible();

  // Verify Recent Projects section
  await expect(
    page.getByText('Recent projects', {
      exact: true
    })
  ).toBeVisible();

  // Locate Open workspace actions
  const projectActions = page.getByText('Open workspace', {
    exact: true
  });

  // Verify at least one project is displayed
  await expect(projectActions.first()).toBeVisible();

  // Count displayed projects
  const projectCount = await projectActions.count();

  expect(projectCount).toBeGreaterThan(0);

  console.log(`Total projects displayed: ${projectCount}`);

  // Verify Create New Project button
  await expect(
    page.getByRole('button', {
      name: /Create New Project/
    })
  ).toBeVisible();

});


// ==========================================
// TEST 2: CREATE NEW PROJECT FORM
// ==========================================

test('Create New Project form displays all required fields', async ({ page }) => {

  // Click Create New Project
  await page.getByRole('button', {
    name: /Create New Project/
  }).click();

  // Verify Project Name
  await expect(
    page.getByText('Project name', {
      exact: false
    }).first()
  ).toBeVisible();

  // Verify Project Description
  await expect(
    page.getByText('Project description', {
      exact: false
    }).first()
  ).toBeVisible();

  // Verify Start Date
  await expect(
    page.getByText('Start date', {
      exact: true
    })
  ).toBeVisible();

  // Verify End Date
  await expect(
    page.getByText('End date', {
      exact: true
    })
  ).toBeVisible();

  // Verify Project Documents section
  await expect(
    page.getByText('Project documents', {
      exact: true
    })
  ).toBeVisible();

  // Verify file upload area
  await expect(
    page.getByText('Drag and drop your files here', {
      exact: true
    })
  ).toBeVisible();

  // Verify Continue button
  await expect(
    page.getByRole('button', {
      name: 'Continue',
      exact: true
    })
  ).toBeVisible();

});
