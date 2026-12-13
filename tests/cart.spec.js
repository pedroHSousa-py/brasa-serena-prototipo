import { expect, test } from '@playwright/test'

const beef = 'Espetinho de carne'
const chicken = 'Espetinho de frango'
const add = async (page, product) => {
  const button = page.getByRole('button', { name: `Adicionar ${product} à Minha Brasa` })
  await (await button.isVisible() ? button : page.getByRole('button', { name: `Aumentar ${product}`, exact: true })).click()
}
const open = (page) => page.getByRole('button', { name: /^Minha Brasa,/ }).click()
const cart = (page) => page.getByRole('dialog', { name: 'Minha Brasa' })
const subtotal = (page, price) => expect(cart(page).locator('.cart-total')).toHaveText(new RegExp(`TotalR\\$\\s${price},00`))

test('adiciona, repete, aumenta, diminui e remove ao chegar a zero', async ({ page }) => {
  await page.goto('/')
  await add(page, beef)
  await expect(page.getByRole('button', { name: 'Minha Brasa, 1 item' })).toBeVisible()
  await open(page)
  await subtotal(page, 12)
  await cart(page).getByRole('button', { name: 'Continuar escolhendo' }).click()
  await add(page, beef)
  await add(page, beef)
  await expect(page.getByRole('button', { name: 'Minha Brasa, 3 itens' })).toBeVisible()
  await open(page)
  await subtotal(page, 36)
  const increase = cart(page).getByRole('button', { name: `Aumentar quantidade de ${beef}` })
  const decrease = cart(page).getByRole('button', { name: `Diminuir quantidade de ${beef}` })
  await increase.click()
  await subtotal(page, 48)
  for (const price of [36, 24, 12, 0]) {
    await decrease.click()
    await subtotal(page, price)
  }
  await expect(cart(page).getByText('Sua brasa ainda está vazia!')).toBeVisible()
  await expect(cart(page).getByRole('listitem')).toHaveCount(0)
  await cart(page).getByRole('button', { name: 'Fechar Minha Brasa' }).click()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 0 itens' })).toBeVisible()
  await expect(page.getByRole('button', { name: `Adicionar ${beef} à Minha Brasa` })).toBeVisible()
})

test('exclui só um produto e limpa toda a Minha Brasa com confirmação', async ({ page }) => {
  await page.goto('/')
  await add(page, beef)
  await add(page, beef)
  await add(page, chicken)
  await open(page)
  await subtotal(page, 34)
  await expect(cart(page).getByText('R$ 12,00 por unidade')).toBeVisible()
  await cart(page).getByRole('button', { name: `Remover ${beef}` }).click()
  await expect(cart(page).getByRole('listitem', { name: beef })).toHaveCount(0)
  await expect(cart(page).getByRole('listitem', { name: chicken })).toBeVisible()
  await expect(cart(page).getByRole('status').filter({ hasText: 'removido' })).toBeVisible()
  await subtotal(page, 10)
  await cart(page).getByRole('button', { name: 'Limpar Minha Brasa' }).click()
  await cart(page).getByRole('button', { name: 'Manter itens' }).click()
  await subtotal(page, 10)
  await cart(page).getByRole('button', { name: 'Limpar Minha Brasa' }).click()
  await cart(page).getByRole('button', { name: 'Sim, limpar' }).click()
  await subtotal(page, 0)
  await expect(cart(page).getByText('Sua brasa ainda está vazia!')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 0 itens' })).toBeVisible()
})

test('persiste itens, quantidades, subtotal e remoção após recarregar', async ({ page }) => {
  await page.goto('/')
  await add(page, beef)
  await add(page, beef)
  await add(page, chicken)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 3 itens' })).toBeVisible()
  await open(page)
  await subtotal(page, 34)
  await cart(page).getByRole('button', { name: `Remover ${chicken}` }).click()
  await subtotal(page, 24)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 2 itens' })).toBeVisible()
  await open(page)
  await expect(cart(page).getByRole('listitem')).toHaveCount(1)
  await subtotal(page, 24)
})

test('emula celular, rola o painel e mantém os controles acessíveis', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto('http://localhost:5175/')
    await page.getByRole('button', { name: 'Abrir menu' }).tap()
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    await page.getByRole('button', { name: 'Fechar menu' }).tap()
    for (const product of [beef, chicken, 'Espetinho de porco', 'Dupla na Brasa', 'Pra Dividir']) await add(page, product)
    await page.getByRole('button', { name: 'Minha Brasa, 5 itens' }).tap()
    await subtotal(page, 132)
    await cart(page).getByRole('button', { name: 'Remover Pra Dividir' }).tap()
    await subtotal(page, 60)
    await cart(page).getByRole('button', { name: `Diminuir quantidade de ${chicken}` }).tap()
    await subtotal(page, 50)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await cart(page).getByRole('button', { name: 'Fechar Minha Brasa' }).tap()
    await expect(page.getByRole('button', { name: 'Minha Brasa, 3 itens' })).toBeVisible()
  } finally {
    await context.close()
  }
})

test('valida dados persistidos antes de calcular o subtotal', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem(
    'brasa-serena:cart:v1', '{"carne":999999,"frango":-1,"queijo":"2","mesa":1.5,"desconhecido":3}',
  ))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Minha Brasa, 99 itens' })).toBeVisible()
  await open(page)
  await expect(cart(page).getByRole('listitem')).toHaveCount(1)
  await expect(cart(page).getByRole('button', { name: `Aumentar quantidade de ${beef}` })).toBeDisabled()
  await expect(cart(page).locator('.cart-total')).toContainText('1.188,00')
})

test('carrega e decodifica as imagens locais sem erros no console', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text()) })
  await page.goto('/')
  const images = page.locator('.hero-photo picture img, img[src*="/images/"]')
  await expect(images).toHaveCount(12)
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0)
    expect(new URL(await image.evaluate((element) => element.currentSrc), page.url()).origin).toBe(new URL(page.url()).origin)
  }
  await expect(images.first()).toHaveAttribute('loading', 'eager')
  for (const image of (await images.all()).slice(1)) await expect(image).toHaveAttribute('loading', 'lazy')
  const drinks = page.locator('.product-photo.beverage img')
  await expect(drinks).toHaveCount(2)
  for (const image of await drinks.all()) await expect(image).toHaveCSS('object-fit', 'contain')
  await add(page, beef)
  await open(page)
  const thumbnail = cart(page).locator('img')
  await expect.poll(() => thumbnail.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0)
  await cart(page).getByRole('button', { name: `Remover ${beef}` }).click()
  await subtotal(page, 0)
  expect(errors).toEqual([])
})
