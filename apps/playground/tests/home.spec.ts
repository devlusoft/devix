import { expect, test } from '@playwright/test'

test('GET / responds with the page rendered on the server', async ({ request }) => {
  const response = await request.get('/')

  expect(response.status()).toBe(200)
  expect(await response.text()).toContain('<h1>Hola devix</h1>')
})

test('a woken counter responds to clicks', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Peras: 10' }).click()

  await expect(page.getByRole('button', { name: 'Peras: 11' })).toBeVisible()
})
