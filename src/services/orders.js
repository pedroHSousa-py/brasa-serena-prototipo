import { operationKey } from './operationKey'
import { containsAlcohol, maxQuantity, products } from '../catalog'
import { deliveryFeeCents, findTable, modalities, payments } from '../config/ordering'

const storageKey = 'brasa-serena:demo-orders:v1'
let sessionOrders

export function quoteOrder(items, mode) {
  const lines = products.flatMap(({ id, name, price }) => {
    const quantity = items[id]
    return Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity
      ? [{ id, name, quantity, unitCents: Math.round(price * 100) }]
      : []
  })
  const subtotalCents = lines.reduce((sum, item) => sum + item.unitCents * item.quantity, 0)
  const feeCents = mode === 'DELIVERY' && modalities.DELIVERY.enabled ? deliveryFeeCents : 0
  return { lines, subtotalCents, feeCents, totalCents: subtotalCents + feeCents }
}

export function readOrders() {
  if (sessionOrders) return sessionOrders
  try {
    const value = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(value)) return value.filter((order) =>
      order && typeof order.id === 'string' && Object.hasOwn(modalities, order.mode)
      && [order.subtotalCents, order.feeCents, order.totalCents].every(Number.isSafeInteger)
      && Array.isArray(order.lines) && order.lines.every((line) =>
        line && typeof line.id === 'string' && typeof line.name === 'string'
        && Number.isSafeInteger(line.quantity) && Number.isSafeInteger(line.unitCents)),
    )
  } catch {
    // A sessão continua disponível em navegadores que bloqueiam o armazenamento.
  }
  return []
}

export async function submitOrder({ items, mode, tableToken, payment, ageConfirmed }) {
  const quote = quoteOrder(items, mode)
  if (!Object.hasOwn(modalities, mode) || !modalities[mode].enabled || !quote.lines.length) {
    throw new Error('Confira a modalidade e os itens do pedido.')
  }
  if (mode === 'DINE_IN' && !findTable(tableToken)) throw new Error('Selecione uma mesa demonstrativa válida.')
  if (containsAlcohol(items) && ageConfirmed !== true) throw new Error('Confirme a maioridade para continuar.')
  if (mode !== 'DINE_IN' && (!Object.hasOwn(payments, payment) || !payments[payment].enabled)) {
    throw new Error('Selecione uma forma de pagamento disponível.')
  }

  const order = {
    id: operationKey(),
    mode,
    tableToken: mode === 'DINE_IN' ? tableToken : null,
    status: 'RECEIVED',
    ...quote,
  }
  sessionOrders = [order, ...readOrders()]
  try {
    localStorage.setItem(storageKey, JSON.stringify(sessionOrders))
  } catch {
    // O pedido demonstrativo fica disponível até a próxima recarga.
  }
  return order
}

export async function requestTableService(token, action) {
  if (!modalities.DINE_IN.enabled || !findTable(token)) throw new Error('Mesa indisponível.')
  return action === 'bill'
    ? 'Solicitação demonstrativa de fechamento registrada nesta tela.'
    : 'Solicitação demonstrativa de atendimento registrada nesta tela.'
}

