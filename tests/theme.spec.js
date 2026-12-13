import { expect, test } from '@playwright/test'

const key = 'brasa:theme:store'
const entry = /\/src\/main\.jsx(?:\?.*)?$/
const light = 'rgb(251, 248, 244)'
const dark = 'rgb(18, 18, 18)'

test('tema automático acompanha o dispositivo e a escolha explícita precede o React', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveCSS('background-color', light)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveCSS('background-color', dark)

  const trigger = page.getByRole('button', { name: 'Tema: Automático' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Automático', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('button', { name: 'Claro', exact: true })).toBeHidden()
  await trigger.click()
  await page.getByRole('button', { name: 'Claro', exact: true }).click()
  await expect(root).toHaveCSS('background-color', light)
  expect(await page.evaluate((name) => localStorage.getItem(name), key)).toBe('light')

  const sibling = await context.newPage()
  try {
    await sibling.emulateMedia({ colorScheme: 'dark' })
    await sibling.route(entry, (route) => route.abort())
    await sibling.goto('/')
    await expect(sibling.locator('#root')).toBeEmpty()
    await expect(sibling.locator('html')).toHaveCSS('background-color', light)
    await sibling.unroute(entry)
    await sibling.reload()

    await page.getByRole('button', { name: 'Tema: Claro' }).click()
    await page.getByRole('button', { name: 'Escuro', exact: true }).click()
    await expect(sibling.getByRole('button', { name: 'Tema: Escuro' })).toBeVisible()
    await expect(sibling.locator('html')).toHaveCSS('background-color', dark)
  } finally {
    await sibling.close()
  }
})

test('preferência anterior é migrada antes do React', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('brasa-serena:theme', 'dark')
    localStorage.setItem('brasa:theme:manager', 'light')
  })
  await page.route(entry, (route) => route.abort())
  await page.emulateMedia({ colorScheme: 'light' })
  for (const [route, color] of [['/', dark], ['/checkout', dark]]) {
    await page.goto(route)
    await expect(page.locator('#root')).toBeEmpty()
    await expect(page.locator('html')).toHaveCSS('background-color', color)
  }
})

test('tema acompanha Minha Brasa, checkout e histórico em viewport estreito', async ({ page }) => {
  await page.goto('/')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const menu = await page.getByRole('button', { name: 'Abrir menu', exact: true }).boundingBox()
    expect(menu.x + menu.width).toBeLessThanOrEqual(width)
  }
  await page.goto('/#cardapio')
  await page.getByRole('button', { name: 'Adicionar Espetinho de carne à Minha Brasa' }).click()
  await page.getByRole('button', { name: 'Minha Brasa, 1 item' }).click()

  const cart = page.getByRole('dialog')
  await cart.getByRole('button', { name: /Tema:/ }).click()
  await cart.getByRole('button', { name: 'Escuro', exact: true }).click()
  await expect(cart).toHaveCSS('background-color', dark)
  await expect(cart).toHaveCSS('color', 'rgb(245, 245, 245)')
  await expect(page.getByRole('dialog')).toBeVisible()
  await cart.getByRole('button', { name: 'Finalizar pedido' }).click()
  await expect(page.locator('.checkout-form')).toHaveCSS('color', 'rgb(245, 245, 245)')
  await expect(page.locator('.order-panel').first()).toHaveCSS('background-color', 'rgb(30, 30, 30)')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.goto('/meus-pedidos')
  await expect(page.getByRole('button', { name: 'Tema: Escuro' })).toBeVisible()
})
