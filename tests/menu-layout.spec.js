import { expect, test } from '@playwright/test'

for (const [width, columns] of [[360, 1], [390, 1], [768, 2], [1024, 3], [1440, 4], [1920, 4]]) {
  test(`grade, filtros fixos e Minha Brasa em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#cardapio')

    const grid = page.locator('.product-grid').first()
    const cards = grid.getByRole('article')
    await expect(cards).toHaveCount(4)
    expect(await grid.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(columns)

    const filters = page.getByRole('group', { name: 'Categorias do cardápio' })
    const header = page.locator('.site-header')
    await page.evaluate(() => {
      const menu = document.getElementById('cardapio')
      window.scrollTo(0, window.scrollY + menu.getBoundingClientRect().top + 540)
    })
    await expect.poll(async () => {
      const bar = await filters.boundingBox()
      const top = await header.boundingBox()
      return Math.abs(bar.y - (top.y + top.height))
    }).toBeLessThan(2)

    await filters.getByRole('button', { name: 'Água', exact: true }).click()
    const title = page.getByRole('heading', { name: 'Água', exact: true })
    await expect(title).toBeInViewport()
    await expect.poll(async () => (await title.boundingBox()).y).toBeGreaterThan((await filters.boundingBox()).y + (await filters.boundingBox()).height - 1)
    await expect(filters.getByRole('button', { name: 'Água', exact: true })).toHaveAttribute('aria-pressed', 'true')
    const singleCard = grid.getByRole('article')
    expect(Math.abs((await singleCard.boundingBox()).width - (await grid.boundingBox()).width / columns)).toBeLessThan(16)

    const search = page.getByRole('searchbox', { name: 'Pesquisar no cardápio' })
    await search.fill('AGUA SEM GAS')
    await expect(page.getByRole('heading', { name: 'Água mineral sem gás 500 ml' })).toBeVisible()
    const add = page.getByRole('button', { name: 'Adicionar Água mineral sem gás 500 ml à Minha Brasa' })
    await add.click()
    await page.getByRole('button', { name: 'Aumentar Água mineral sem gás 500 ml', exact: true }).click()
    await page.getByRole('button', { name: 'Minha Brasa, 2 itens' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.locator('.cart-total')).toContainText('6,00')
    await page.reload()
    await page.getByRole('button', { name: 'Minha Brasa, 2 itens' }).click()
    await drawer.getByRole('button', { name: 'Diminuir quantidade de Água mineral sem gás 500 ml' }).click()
    await expect(drawer.locator('.cart-total')).toContainText('3,00')
    await drawer.getByRole('button', { name: 'Remover Água mineral sem gás 500 ml' }).click()
    await expect(drawer.locator('.cart-total')).toContainText('0,00')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}
