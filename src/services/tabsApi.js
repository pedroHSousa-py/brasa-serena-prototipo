import { api } from './api'
import { mapOrder } from './ordersApi'

export const tableSession = () => api('/tables/session')
export const exchangeTable = (token) => api('/tables/session', { method: 'POST', body: { token }, deduplicate: true })
export async function tableOrders(id) {
  const tab = await api(`/tabs/${encodeURIComponent(id)}`)
  return { ...tab, orders: tab.orders.map(mapOrder) }
}
export const requestService = (id, action) => api(`/tabs/${encodeURIComponent(id)}/requests`, {
  method: 'POST', body: { action },
})

