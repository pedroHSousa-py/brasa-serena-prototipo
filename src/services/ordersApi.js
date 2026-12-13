import { operationKey } from './operationKey'
import { api } from './api'

const pendingKey = 'brasa-serena:pending-order:v1'
let pendingOrder

export const isClosedOrderError = (error) => error?.status === 409
  && error.message === 'O estabelecimento está com o expediente fechado e ainda não está recebendo pedidos.'

export function orderAttempt(items, mode, tableId) {
  const scope = JSON.stringify([mode, tableId ?? null, Object.entries(items).sort(([left], [right]) => left.localeCompare(right))])
  try {
    pendingOrder ??= JSON.parse(sessionStorage.getItem(pendingKey))
  } catch {
    // A aba ainda pode repetir a tentativa enquanto permanecer aberta.
  }
  if (pendingOrder?.scope === scope && typeof pendingOrder.key === 'string') return pendingOrder.key
  pendingOrder = { scope, key: operationKey() }
  try { sessionStorage.setItem(pendingKey, JSON.stringify(pendingOrder)) } catch { /* armazenamento opcional */ }
  return pendingOrder.key
}

export function clearOrderAttempt() {
  pendingOrder = null
  try { sessionStorage.removeItem(pendingKey) } catch { /* armazenamento opcional */ }
}

function input(items, mode) {
  return { mode, items: Object.entries(items).map(([product_code, quantity]) => ({ product_code, quantity })) }
}

function mapQuote(result) {
  return {
    lines: result.items.map(({ product_code, product_name, quantity, unit_price_cents }) =>
      ({ id: product_code, name: product_name, quantity, unitCents: unit_price_cents })),
    subtotalCents: result.subtotal_cents, feeCents: result.fee_cents, totalCents: result.total_cents,
    signature: result.signature,
  }
}

export function mapOrder(result) {
  return { ...mapQuote(result), id: result.id, code: result.code, createdAt: result.created_at_local || result.created_at, mode: result.mode, status: result.status,
    payment: result.payment_method, paymentStatus: result.payment_status, discountCents: result.discount_cents ?? 0,
    productionQuantity: result.production_quantity ?? 0, deliveredQuantity: result.delivered_quantity ?? 0,
    fulfillmentPhase: result.fulfillment_phase }
}

export async function getQuote(items, mode) {
  return mapQuote(await api('/orders/quote', { method: 'POST', body: input(items, mode), deduplicate: true }))
}

export async function placeOrder({ items, mode, payment, ageConfirmed, details, key, signature }) {
  await api('/orders/session', { method: 'POST', deduplicate: true })
  const deliveryAddress = [details.address, details.number, details.district, details.complement, details.reference]
    .filter(Boolean).join(', ')
  const body = { ...input(items, mode), quote_signature: signature, age_confirmed: ageConfirmed,
    notes: details.notes || null }
  if (mode !== 'DINE_IN') {
    body.contact_name = details.name
    body.contact_phone = details.whatsapp?.replace(/\D/g, '')
    body.payment_method = payment
    if (payment === 'CASH' && details.change) body.cash_tendered_cents = Math.round(Number(details.change.replace(',', '.')) * 100)
  }
  if (mode === 'DELIVERY') body.delivery_address = deliveryAddress
  return mapOrder(await api('/orders', { method: 'POST', body, headers: { 'Idempotency-Key': key } }))
}

export async function loadOrders(id) {
  if (id) return [mapOrder(await api(`/orders/${encodeURIComponent(id)}`))]
  return (await api('/orders')).map(mapOrder)
}

