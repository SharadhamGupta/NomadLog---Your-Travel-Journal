import { expect, test } from '@playwright/test'

test('home page communicates the product value and has keyboard navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('NomadLog')
  await expect(page.getByRole('heading', { name: /keep the places that changed you/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /skip to content/i })).toHaveCount(1)
  await page.getByRole('link', { name: /discover/i }).first().click()
  await expect(page).toHaveURL(/\/discover/)
})

test('discovery controls are usable and URL-backed', async ({ page }) => {
  await page.goto('/discover')
  await page.getByRole('textbox', { name: /search journals/i }).fill('mountains')
  await expect(page).toHaveURL(/q=mountains/)
  await expect(page.getByRole('button', { name: /clear all/i })).toBeVisible()
})

test('registration form exposes accessible required fields', async ({ page }) => {
  await page.goto('/register')
  await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible()
  await expect(page.getByLabel('Username')).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
})
