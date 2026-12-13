import { useEffect, useReducer } from 'react'
import { maxQuantity } from './catalog'
import { useFixtures } from './useOrdering'

export { maxQuantity }
const storageKey = 'brasa-serena:cart:v1'
const priceKey = 'brasa-serena:cart-prices:v1'

function readCart(products) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    const storedPrices = JSON.parse(localStorage.getItem(priceKey))
    const items = Object.fromEntries(Object.entries(saved ?? {}).flatMap(([id, quantity]) => {
      const valid = id !== 'queijo' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(id)
        && (!useFixtures || products.some((product) => product.id === id))
      return valid && Number.isSafeInteger(quantity) && quantity > 0 ? [[id, Math.min(quantity, maxQuantity)]] : []
    }))
    const prices = Object.fromEntries(Object.keys(items).flatMap((id) => {
      const price = storedPrices?.[id]
      return price && Number.isSafeInteger(price.cents) && price.cents >= 0 && typeof price.name === 'string'
        ? [[id, { cents: price.cents, name: price.name.slice(0, 160) }]] : []
    }))
    const notice = Number.isSafeInteger(saved?.queijo) && saved.queijo > 0
      ? 'O queijo coalho saiu do cardápio e foi retirado da sua Minha Brasa.' : ''
    return { items, prices, notice, feedback: null }
  } catch {
    return { items: {}, prices: {}, notice: '', feedback: null }
  }
}

function updateCart(state, { type, id, product }) {
  const sequence = (state.feedback?.sequence ?? 0) + 1
  if (type === 'clear') return {
    ...state, items: {}, prices: {}, feedback: { sequence, type, message: 'Minha Brasa foi esvaziada.' },
  }
  if (type === 'add' && (!product || product.available === false)) return state

  const current = state.items[id] ?? 0
  let quantity = 0
  if (type === 'add') quantity = Math.min(maxQuantity, current + 1)
  if (type === 'decrease') quantity = Math.max(0, current - 1)
  if (quantity === current) return state

  const items = { ...state.items }
  const prices = { ...state.prices }
  if (quantity === 0) {
    delete items[id]
    delete prices[id]
  } else {
    items[id] = quantity
    if (!prices[id] && product) prices[id] = {
      cents: product.priceCents ?? Math.round(product.price * 100), name: product.name,
    }
  }

  const name = product?.name ?? state.prices[id]?.name ?? id
  const message = quantity === 0 ? `${name} removido da Minha Brasa.`
    : type === 'add' ? `${name} adicionado à Minha Brasa (${quantity}).`
      : `${name}: ${quantity} na Minha Brasa.`
  return { ...state, items, prices, feedback: { sequence, type, id, message } }
}

export function useCart(products) {
  const [{ items, prices, feedback, notice }, dispatch] = useReducer(updateCart, products, readCart)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items))
      localStorage.setItem(priceKey, JSON.stringify(prices))
    } catch {
      // O carrinho continua disponível na sessão se o navegador bloquear a gravação.
    }
  }, [items, prices])

  const count = Object.values(items).reduce((sum, quantity) => sum + quantity, 0)
  return { items, prices, count, feedback, notice,
    dispatch: (action) => dispatch({ ...action, product: products.find((item) => item.id === action.id) }) }
}

