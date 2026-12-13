import { api } from './api'
import { drinkCategories } from '../catalogPresentation'

const groupOrder = ['espetinhos', 'acompanhamentos', 'combos', 'cervejas', 'refrigerantes', 'agua']
const displayOrder = ['carne', 'frango', 'porco', 'linguica', 'baiao', 'batata', 'dupla', 'mesa', 'heineken-330',
  'heineken-600', 'skol-600', 'coca-350', 'fanta-uva-350', 'fanta-laranja-350', 'agua-500']

function ordered(entries, order) {
  const positions = new Map(order.map((code, index) => [code, index]))
  return entries.sort((left, right) => (positions.get(left.id) ?? Infinity) - (positions.get(right.id) ?? Infinity)
    || left.name.localeCompare(right.name, 'pt-BR'))
}

async function allProducts() {
  const products = []
  for (let offset = 0; ; offset += 200) {
    const page = await api(`/products?include_unavailable=true&limit=200&offset=${offset}`)
    products.push(...page)
    if (page.length < 200) return products
  }
}

export async function loadCatalog() {
  const [categories, products] = await Promise.all([api('/categories'), allProducts()])
  const groups = new Map(categories.map(({ id, code }) => [id, code]))
  return {
    categories: ordered(categories.map(({ code, name, position }) => ({ id: code, label: name, name, position })), groupOrder)
      .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)),
    products: ordered(products.map((product) => ({
      id: product.code, category: groups.get(product.category_id), name: product.name, presentation: product.presentation,
      label: product.volume_ml ? product.name.replace(/\s+\d+\s*ml$/i, '') : undefined,
      weightGrams: product.weight_grams,
      volumeMl: product.volume_ml, beverage: drinkCategories.has(groups.get(product.category_id)),
      description: product.description, priceCents: product.price_cents, price: product.price_cents / 100,
      alcoholic: product.alcoholic, available: product.active && !product.temporarily_unavailable && product.stock_available !== false,
      photo: product.photo, photoOverride: product.photo_override,
    })), displayOrder).sort((a, b) => (a.presentation?.position ?? Infinity) - (b.presentation?.position ?? Infinity)),
  }
}

