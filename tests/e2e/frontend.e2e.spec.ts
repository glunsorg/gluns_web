import { test, expect } from '@playwright/test'

test.describe('GLUNS public website', () => {
  test('loads the GLUNS homepage instead of the starter template', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/GLUNS/i)
    await expect(page.locator('body')).toContainText(
      /Global Leaders United Nations Symposium|GLUNS/i,
    )
  })

  test('registration page is reachable with an event context', async ({ page }) => {
    await page.goto('/registration?event=sample-event')
    await expect(page).toHaveURL(/\/registration\?event=sample-event/)
    await expect(page.locator('body')).toContainText(/Sign in|Sign up/i)
  })
})
