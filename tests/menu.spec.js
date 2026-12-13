import { expect, test } from '@playwright/test'

const categories = { Todos: 15, Espetinhos: 4, Acompanhamentos: 2, Combos: 2, Cervejas: 3, Refrigerantes: 3, Água: 1 }
const categoryBar = (page) => page.getByRole('group', { name: 'Categorias do cardápio' })
const filter = (page, name) => categoryBar(page).getByRole('button', { name, exact: true }).click()
const product = (page, name) => page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) })
const drawer = (page) => page.getByRole('dialog', { name: 'Minha Brasa' })
const openCart = (page) => page.getByRole('button', { name: /^Minha Brasa,/ }).click()

test('categorias, pesquisa por nome, categoria e descrição e composições dos combos', async ({ page }) => {
  await page.goto('/#cardapio')
  for (const [name, count] of Object.entries(categories)) {
    await filter(page, name)
    await expect(page.getByRole('article')).toHaveCount(count)
  }
  await filter(page, 'Todos')
  const search = page.getByRole('searchbox', { name: 'Pesquisar no cardápio' })
  await search.fill('  LINGUICA  ')
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(product(page, 'Espetinho de linguiça')).toBeVisible()
  await search.fill('REFRIGERANTES')
  await expect(page.getByRole('article')).toHaveCount(3)
  await search.fill('ARROZ FEIJAO')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(product(page, 'Baião de dois')).toBeVisible()
  await filter(page, 'Combos')
  await expect(page.getByRole('heading', { name: 'Nenhum produto encontrado' })).toBeVisible()
  await page.getByRole('button', { name: 'Limpar filtros' }).click()
  await filter(page, 'Combos')
  await expect(product(page, 'Dupla na Brasa')).toContainText('uma porção de baião de dois')
  await expect(product(page, 'Pra Dividir')).toContainText('dois de linguiça e uma porção de batata frita')
  await expect(product(page, 'Pra Dividir')).toContainText('72,00')
  await expect(page.getByText(/queijo coalho/i)).toHaveCount(0)
})

test('todos os produtos podem ser adicionados e removidos e cada volume mantém identidade', async ({ page }) => {
  await page.goto('/#cardapio')
  const buttons = page.getByRole('button', { name: /^Adicionar .+ à Minha Brasa$/ })
  await expect(buttons).toHaveCount(15)
  const names = await buttons.evaluateAll((elements) => elements.map((button) => button.getAttribute('aria-label')))
  for (const name of names) await page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 15 itens' })).toBeVisible()
  await openCart(page)
  await expect(drawer(page).getByRole('listitem')).toHaveCount(15)
  const small = 'Heineken Long Neck 330 ml'
  const large = 'Heineken Garrafa 600 ml'
  await drawer(page).getByRole('button', { name: `Aumentar quantidade de ${small}` }).click()
  await expect(drawer(page).getByRole('listitem', { name: small })).toContainText('20,00')
  await expect(drawer(page).getByRole('listitem', { name: large })).toContainText('16,00')
  await expect(drawer(page).locator('.cart-total')).toContainText('233,00')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Minha Brasa, 16 itens' })).toBeVisible()
  await openCart(page)
  await drawer(page).getByRole('button', { name: `Diminuir quantidade de ${small}` }).click()
  await drawer(page).getByRole('button', { name: `Remover ${large}` }).click()
  await expect(drawer(page).getByRole('listitem', { name: small })).toBeVisible()
  await expect(drawer(page).locator('.cart-total')).toContainText('207,00')
  const removeButtons = drawer(page).getByRole('button', { name: /^Remover / })
  const removeNames = await removeButtons.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))
  for (const remove of removeNames) {
    await drawer(page).getByRole('button', { name: remove, exact: true }).click()
  }
  await expect(drawer(page).locator('.cart-total')).toContainText('0,00')
})

test('migra carrinho antigo, avisa sobre queijo coalho e confirma maioridade antes do envio', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('catalog-test-seeded')) {
      localStorage.setItem('brasa-serena:cart:v1', JSON.stringify({ queijo: 3, carne: 1, 'heineken-330': 1 }))
      sessionStorage.setItem('catalog-test-seeded', '1')
    }
  })
  await page.goto('/')
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'O queijo coalho saiu' })).toBeVisible()
  await openCart(page)
  await expect(drawer(page).getByText(/queijo coalho saiu/)).toBeVisible()
  await expect(drawer(page).getByRole('listitem')).toHaveCount(2)
  await expect(drawer(page).locator('.cart-total')).toContainText('22,00')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('brasa-serena:cart:v1'))).not.toContain('queijo')
  await drawer(page).getByRole('button', { name: 'Finalizar pedido' }).click()
  await page.getByLabel('Nome', { exact: true }).fill('Pessoa Teste')
  await page.getByLabel('WhatsApp com DDD').fill('85900000000')
  await page.getByLabel('Forma de pagamento').selectOption('PIX')
  const age = page.getByRole('checkbox', { name: 'Confirmo que tenho 18 anos ou mais.' })
  const submit = page.getByRole('button', { name: 'Registrar pedido (demo)' })
  await submit.click()
  await expect(age).toBeFocused()
  await expect(page.getByText('A idade deverá ser verificada no atendimento.')).toBeVisible()
  await age.check()
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Acompanhar pedido' })).toBeVisible()
})

test('categorias rolam no celular sem alargar a página e preservam o cabeçalho fixo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  const header = page.locator('.site-header')
  await page.getByRole('button', { name: 'Abrir menu' }).click()
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Cardápio' }).click()
  await expect(header).toHaveClass(/compact/)
  await expect.poll(() => categoryBar(page).evaluate((element) => element.scrollWidth - element.clientWidth)).toBeGreaterThan(0)
  await filter(page, 'Água')
  await expect.poll(() => categoryBar(page).evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  await expect(product(page, 'Água mineral sem gás 500 ml')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  expect((await header.boundingBox()).y).toBe(0)
})

