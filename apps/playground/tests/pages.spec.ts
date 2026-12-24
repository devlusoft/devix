import { type Page, expect, test } from '@playwright/test'

const PAGES = [
  { url: '/', heading: 'Hola devix' },
  { url: '/products', heading: 'Productos' },
  { url: '/products/', heading: 'Productos' },
  { url: '/products/new', heading: 'Nuevo producto' },
  { url: '/about', heading: 'Acerca de devix' },
]

function collectConsoleProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}

async function downloadedScripts(page: Page, url: string): Promise<string> {
  const scripts: Promise<string>[] = []
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') scripts.push(response.text())
  })
  await page.goto(url, { waitUntil: 'networkidle' })
  return (await Promise.all(scripts)).join('\n')
}

async function addToCart(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Carrito: 0' }).click()
  await expect(page.getByRole('button', { name: 'Carrito: 1' })).toBeVisible()
}

for (const { url, heading } of PAGES) {
  test(`${url} arrives rendered with its layout`, async ({ request }) => {
    const response = await request.get(url)
    const html = await response.text()

    expect(response.status()).toBe(200)
    expect(html).toContain(`>${heading}</h1>`)
    expect(html).toContain('aria-label="Principal"')
  })

  test(`${url} hydrates without console problems`, async ({ page }) => {
    const problems = collectConsoleProblems(page)

    await page.goto(url, { waitUntil: 'networkidle' })

    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    expect(problems).toEqual([])
  })
}

test('/products arrives with the content of its nested layout', async ({ request }) => {
  const response = await request.get('/products')

  expect(await response.text()).toContain('Carrito: 0')
})

test('a file next to a page has no URL', async ({ request }) => {
  const response = await request.get('/products/product-table')

  expect(response.status()).toBe(404)
  expect(await response.text()).not.toContain('Cuaderno')
})

test('a URL with a doubled slash has no page', async ({ request }) => {
  const response = await request.get('/products//new')

  expect(response.status()).toBe(404)
  expect(await response.text()).toContain('404 | Not Found')
})

test('the counter in / adds 1 with each click', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Manzanas: 0' }).click()
  await page.getByRole('button', { name: 'Manzanas: 1' }).click()

  await expect(page.getByRole('button', { name: 'Manzanas: 2' })).toBeVisible()
})

test('navigating and going back keep the state of the shared layout', async ({ page }) => {
  await page.goto('/products')
  await addToCart(page)

  await page.getByRole('link', { name: 'Nuevo producto' }).click()
  await expect(page.getByRole('heading', { name: 'Nuevo producto' })).toBeVisible()
  await expect(page).toHaveURL('/products/new')
  await expect(page.getByRole('button', { name: 'Carrito: 1' })).toBeVisible()

  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible()
  await expect(page).toHaveURL('/products')
  await expect(page.getByRole('button', { name: 'Carrito: 1' })).toBeVisible()
})

for (const href of ['/products/product-table', '/products/product-table#stock']) {
  test(`a link to ${href}, which has no page, loads from the server`, async ({ page }) => {
    await page.goto('/products')
    await addToCart(page)
    await page.evaluate((target) => {
      const link = document.createElement('a')
      link.href = target
      link.textContent = 'Tabla'
      document.body.append(link)
    }, href)

    const loaded = page.waitForResponse(
      (response) =>
        response.request().isNavigationRequest() &&
        new URL(response.url()).pathname === '/products/product-table',
    )
    await page.getByRole('link', { name: 'Tabla' }).click()

    expect((await loaded).status()).toBe(404)
    await expect(page.getByRole('heading', { name: '404 | Not Found' })).toBeVisible()
    await page.waitForLoadState('networkidle')

    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible()
  })
}

test('/ does not download the JavaScript of /products', async ({ page }) => {
  expect(await downloadedScripts(page, '/')).not.toContain('Cuaderno')
})

test('/products downloads its own JavaScript', async ({ page }) => {
  expect(await downloadedScripts(page, '/products')).toContain('Cuaderno')
})
