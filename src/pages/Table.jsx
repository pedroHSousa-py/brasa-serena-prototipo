import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { formatPrice } from '../catalog'
import { findTable, modalities } from '../config/ordering'
import { readOrders, requestTableService } from '../services/orders'
import { exchangeTable, requestService, tableOrders, tableSession } from '../services/tabsApi'
import { ApiState } from '../ApiState'
import { useFixtures, useResource } from '../useOrdering'

export function TableUnavailable() {
  return <section className="wrap simple-page order-page">
    <h1>QR Code da mesa indisponível</h1>
    <p>Este código pode estar incorreto, expirado ou revogado. Chame a equipe para receber um novo QR Code.</p>
    <Link className="button primary" to="/#cardapio">Ver cardápio público</Link>
  </section>
}

export function Table({ count }) {
  const { token } = useParams()
  const navigate = useNavigate()
  const session = useResource(() => token === 'atendimento' ? tableSession() : exchangeTable(token), useFixtures ? null : token)
  const table = useFixtures ? findTable(token) : session.value
  const ordersResult = useResource(() => tableOrders(table.id), useFixtures ? null : table?.id ?? null)
  const [message, setMessage] = useState('')
  const pending = useRef(false)
  const route = useFixtures ? token : 'atendimento'
  useEffect(() => {
    if (!useFixtures && session.value && token !== 'atendimento') navigate('/mesa/atendimento', { replace: true })
  }, [session.value, navigate, token])

  const retryOrders = ordersResult.retry
  const retrySession = session.retry
  useEffect(() => {
    if (!useFixtures && table?.id && token === 'atendimento') {
      const timer = setInterval(retryOrders, 5000)
      return () => clearInterval(timer)
    }
  }, [retryOrders, table?.id, token])
  useEffect(() => {
    if (ordersResult.error?.status === 404) retrySession()
  }, [ordersResult.error, retrySession])

  if ([401, 404, 422].includes(session.error?.status)) return <TableUnavailable />
  if ((session.loading && !session.value) || session.error) {
    return <section className="wrap simple-page order-page"><h1>Atendimento em mesa</h1>
      <ApiState {...session} loadingText="Validando sessão da mesa…" /></section>
  }
  if (!table || (useFixtures && !modalities.DINE_IN.enabled)) {
    return <TableUnavailable />
  }

  const orders = (useFixtures ? readOrders().filter((order) => order.tableToken === token) : ordersResult.value?.orders ?? [])
    .filter((order) => !['CANCELED', 'CANCELLED'].includes(order.status))
  const total = orders.reduce((sum, order) => sum + order.totalCents, 0)
  const discounts = orders.reduce((sum, order) => sum + (order.discountCents ?? 0), 0)

  async function sendRequest(action) {
    if (pending.current) return
    pending.current = true
    try {
      if (useFixtures) setMessage(await requestTableService(token, action))
      else {
        await requestService(table.id, action)
        setMessage(action === 'bill' ? 'Solicitação de fechamento registrada na comanda.' : 'Solicitação de atendimento registrada na comanda.')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      pending.current = false
    }
  }

  return (
    <section className="wrap simple-page order-page">
      <h1>{table.label}</h1>
      <p>{useFixtures ? 'Mesa demonstrativa. A comanda e as solicitações ficam restritas à demonstração.'
        : 'Consulte o consumo e envie solicitações para sua comanda.'}</p>
      <div className="checkout-grid">
        <section className="order-panel">
          <h2>Consumo da mesa</h2>
          {orders.filter((order) => order.deliveredQuantity > 0 && order.deliveredQuantity < order.productionQuantity)
            .map((order) => <p key={order.id}>{order.code} · {order.deliveredQuantity} de {order.productionQuantity} unidades entregues.</p>)}
          {(ordersResult.loading && !ordersResult.value) || ordersResult.error ? <ApiState {...ordersResult} loadingText="Consultando comanda…" />
            : orders.length ? <ul className="order-lines">
              {orders.flatMap((order) => order.lines.map((line) => (
                <li key={`${order.id}-${line.id}`}><span>{line.quantity} × {line.name}</span>
                  <strong>{formatPrice(line.quantity * line.unitCents / 100)}</strong></li>
              )))}
            </ul> : <p>Esta comanda ainda está vazia.</p>}
          {(!ordersResult.loading || ordersResult.value) && !ordersResult.error && <dl className="order-values"><div><dt>Total do consumo</dt><dd>{formatPrice(total / 100)}</dd></div>
            {discounts > 0 && <div><dt>Descontos</dt><dd>{formatPrice(discounts / 100)}</dd></div>}
            {ordersResult.value && <><div><dt>Recebido</dt><dd>{formatPrice(ordersResult.value.net_cents / 100)}</dd></div>
              <div><dt>Saldo</dt><dd>{formatPrice(ordersResult.value.balance_cents / 100)}</dd></div></>}
          </dl>}
          <div className="order-actions">
            <Link className="button primary" to={`/?mesa=${route}#cardapio`}>Adicionar produtos</Link>
            <Link className="button outline" to={`/checkout?mesa=${route}`}>Novo pedido ({count})</Link>
          </div>
        </section>
        <section className="order-panel">
          <h2>Atendimento</h2>
          <p>O pagamento é feito no fechamento da conta.</p>
          <div className="order-actions">
            <button type="button" className="button outline" onClick={() => sendRequest('service')}>Solicitar atendimento</button>
            <button type="button" className="button outline" onClick={() => sendRequest('bill')}>Solicitar fechamento da conta</button>
          </div>
          <p role="status">{message}</p>
        </section>
      </div>
    </section>
  )
}

