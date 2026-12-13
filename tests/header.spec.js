import { expect, test } from '@playwright/test'

for (const width of [1280, 360]) {
  test(`mantém a logo no cabeçalho e as seções visíveis em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 })
    await page.goto('/')
    const header = page.locator('.site-header')
    const logo = header.getByRole('img', { name: 'Brasa Serena' })
    const nav = header.getByRole('navigation')
    const geometry = () => header.evaluate((element) => {
      const frame = element.getBoundingClientRect()
      const image = element.querySelector('img')
      const brand = image.getBoundingClientRect()
      const center = (box) => box.top + box.height / 2
      const controls = [...element.querySelectorAll('nav a, .cart-button, .menu-toggle')]
        .filter((control) => control.getClientRects().length)
      return {
        height: frame.height,
        logoHeight: brand.height,
        fixed: frame.top === 0,
        contained: brand.top >= frame.top && brand.bottom <= frame.bottom,
        aligned: [image, ...controls].every((control) =>
          Math.abs(center(control.getBoundingClientRect()) - center(frame)) < 2),
        fit: getComputedStyle(image).objectFit,
        square: Math.abs(brand.width - brand.height) < 1,
      }
    })

    await expect(logo).toBeVisible()
    const aligned = { fixed: true, contained: true, aligned: true, square: true }
    await expect.poll(geometry).toMatchObject({ ...aligned, fit: 'contain' })
    const expanded = await geometry()

    await page.evaluate(() => window.scrollTo({ top: 650, behavior: 'instant' }))
    await expect(header).toHaveClass(/compact/)
    if (width === 360) await expect.poll(async () => (await geometry()).height).toBe(expanded.height)
    else await expect.poll(async () => (await geometry()).height).toBeLessThan(expanded.height - 15)
    await expect.poll(geometry).toMatchObject(aligned)
    const compact = await geometry()
    if (width === 360) expect(compact.logoHeight).toBe(expanded.logoHeight)
    else expect(compact.logoHeight).toBeLessThan(expanded.logoHeight)

    for (const label of ['Cardápio', 'Sobre nós']) {
      if (width === 360) await header.getByRole('button', { name: 'Abrir menu' }).click()
      await nav.getByRole('link', { name: label, exact: true }).click()
      const title = page.getByRole('heading', { name: label, exact: true })
      await expect.poll(async () => {
        const headingBox = await title.boundingBox()
        const headerBox = await header.boundingBox()
        return Boolean(headingBox && headerBox &&
          headingBox.y >= headerBox.y + headerBox.height && headingBox.y + headingBox.height <= 720)
      }).toBe(true)
    }

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect(header).not.toHaveClass(/compact/)
    await expect.poll(async () => (await geometry()).height).toBe(expanded.height)
    expect((await geometry()).contained).toBe(true)
  })
}
