import { expect, test } from '@playwright/test'

const product = (page) => page.locator('[data-product="carne"]')
const add = (page) => product(page).getByRole('button', { name: /Adicionar/ })
const cart = (page) => page.getByRole('dialog', { name: 'Minha Brasa' })

test('desktop revela cartões uma vez, amplia somente a foto e confirma o evento do carrinho', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.setViewportSize({ width: 1440, height: 850 })
  await page.goto('/')
  await expect(page.locator('#hero-title')).toHaveCSS('animation-name', 'enter-content')
  await expect(page.locator('.hero-copy')).toHaveCSS('animation-delay', '0.055s')
  await product(page).scrollIntoViewIfNeeded()
  await expect(product(page)).toHaveAttribute('data-revealed', 'true')
  await product(page).hover()
  await expect(product(page)).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -4)')
  await expect(product(page).locator('img')).toHaveCSS('scale', '1.035')
  await expect(product(page).locator('.product-photo')).toHaveCSS('overflow', 'hidden')

  await add(page).click()
  await expect(product(page).getByRole('group', { name: 'Quantidade de Espetinho de carne' })).toContainText('1')
  await expect(page.getByRole('status').filter({ hasText: 'adicionado à Minha Brasa' })).toBeVisible()
  await expect.poll(() => product(page).evaluate((card) => card.getAnimations()
    .some((animation) => animation.animationName === 'enter-content' && animation.playState === 'running'))).toBe(false)

  await page.getByRole('button', { name: 'Minha Brasa, 1 item' }).click()
  await expect(cart(page)).toBeVisible()
  await expect(cart(page)).toHaveCSS('translate', '0px')
  await expect.poll(() => cart(page).evaluate((dialog) => getComputedStyle(dialog, '::backdrop').opacity)).toBe('1')
  await cart(page).getByRole('button', { name: /Remover Espetinho de carne/ }).click()
  await expect(cart(page).getByRole('status')).toContainText('removido')
  await page.keyboard.press('Escape')
  await expect(cart(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 0 itens' })).toBeFocused()
  expect(errors).toEqual([])
})

test('mobile com movimento reduzido preserva navegação, filtros, pesquisa e checkout', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: 'http://localhost:5175',
    viewport: { width: 390, height: 730 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('#hero-title')).toHaveCSS('animation-name', 'none')
    await page.getByRole('button', { name: 'Abrir menu' }).tap()
    await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Cardápio' }).tap()
    const header = page.locator('.site-header')
    await expect(header).toHaveClass(/compact/)
    const filters = page.getByRole('group', { name: 'Categorias do cardápio' })
    await filters.getByRole('button', { name: 'Espetinhos' }).tap()
    await page.getByRole('searchbox', { name: 'Pesquisar no cardápio' }).fill('CARNE BOVINA')
    await expect(page.locator('.product')).toHaveCount(1)
    await expect(product(page)).toHaveCSS('animation-name', 'none')
    await add(page).tap()
    await expect(product(page).getByRole('group', { name: 'Quantidade de Espetinho de carne' })).toContainText('1')
    await page.getByRole('button', { name: 'Minha Brasa, 1 item' }).tap()
    await expect(cart(page)).toHaveCSS('transition-duration', '0s')
    await cart(page).getByRole('button', { name: 'Finalizar pedido' }).tap()
    await expect(page.getByRole('heading', { name: 'Finalizar pedido' })).toBeVisible()
    await page.getByRole('radio', { name: 'Consumo em mesa' }).check()
    await expect(page.getByRole('group', { name: 'Identificação da mesa' })).toHaveCSS('animation-name', 'none')
    await page.getByRole('combobox', { name: 'Mesa', exact: true }).selectOption('demo-01')
    await page.getByRole('button', { name: 'Enviar para a comanda (demo)' }).tap()
    await expect(page.getByRole('status').filter({ hasText: 'Pedido demonstrativo registrado' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  } finally {
    await context.close()
  }
})

test('toque com movimento padrão revela conteúdo sem ampliar fotos por hover', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference',
  })
  try {
    const page = await context.newPage()
    await page.goto('http://localhost:5175/#cardapio')
    await product(page).scrollIntoViewIfNeeded()
    await expect(product(page)).toHaveAttribute('data-revealed', 'true')
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(false)
    await add(page).tap()
    await expect(product(page).locator('img')).toHaveCSS('scale', 'none')
    await page.locator('.about-figure').scrollIntoViewIfNeeded()
    await expect(page.locator('.about-figure')).toHaveAttribute('data-revealed', 'true')
  } finally {
    await context.close()
  }
})
