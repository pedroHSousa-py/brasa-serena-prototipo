import { useEffect, useState } from 'react'
import { Check, Flame } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { formatPrice } from '../catalog'
import { findTable, modalities, payments } from '../config/ordering'
import { orderProgress } from '../services/orderStatus'
import { readOrders } from '../services/orders'
import { loadOrders } from '../services/ordersApi'
import { orderSocketUrl } from '../services/api'
import { ApiState } from '../ApiState'
import { useFixtures, useResource } from '../useOrdering'
import { OrderSummary } from './OrderSummary'

const orderLabel = (order) => order.code?.startsWith('Pedido ') ? order.code : 'Pedido ' + (order.code || order.id.slice(0, 8).toUpperCase())
const orderDate = (value) => value && new Date(value).toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })

function Timeline({ mode, status, fulfillmentPhase }) {
  const steps = useFixtures ? orderProgress(mode) : [
    ['RECEIVED', 'Pedido recebido'], ['CONFIRMED', 'Pedido confirmado'],
    ['PREPARING', status === 'PREPARING' && fulfillmentPhase === 'DRINKS_PENDING' ? 'Separando bebidas' : 'Em preparo'],
    ['READY', 'Pedido pronto'], ['COMPLETED', 'Finalizado'],
  ]
  const activeIndex = steps.findIndex(([value]) => value === status)

  return (
    <ol className="order-timeline" aria-label="Etapas do pedido">
      {['CANCELED', 'CANCELLED'].includes(status) ? (
        <>
          <li><span>Pedido recebido</span></li>
          <li aria-current="step"><Flame size={18} aria-hidden="true" /><span>Cancelado</span></li>
        </>
      ) : steps.map(([value, label], index) => (
        <li key={value} aria-current={index === activeIndex ? 'step' : undefined}>
          {index === activeIndex && <Flame size={18} aria-hidden="true" />}
          <span>{label}</span>{index < activeIndex && <span className="sr-only"> concluído</span>}
        </li>
      ))}
    </ol>
  )
}

export function Orders() {
  const { id } = useParams()
  const { state } = useLocation()
  const [previewMode, setPreviewMode] = useState('PICKUP')
  const [previewStatus, setPreviewStatus] = useState('RECEIVED')
  const history = useResource(() => loadOrders(id), useFixtures ? null : id ?? 'history')
  const orders = useFixtures ? readOrders() : history.value ?? []
  const order = orders.find((entry) => entry.id === id)
  const table = findTable(order?.tableToken)
  const { retry } = history
  const liveId = !useFixtures && order ? order.id : null
  useEffect(() => {
    if (!liveId || !window.WebSocket) return
    const socket = new WebSocket(orderSocketUrl(liveId))
    socket.onopen = retry
    socket.onmessage = (event) => {
      try {
        if (['order.status_changed', 'order.payment_changed', 'order.production_changed'].includes(JSON.parse(event.data).type)) retry()
      } catch {
        // Mensagens fora do contrato não alteram o estado da página.
      }
    }
    const fallback = setInterval(() => { if (socket.readyState !== WebSocket.OPEN) retry() }, 15000)
    return () => { clearInterval(fallback); socket.close() }
  }, [liveId, retry])

  if (history.error?.status !== 404 && ((history.loading && !history.value) || history.error)) {
    return <section className="wrap simple-page order-page"><h1>Meus pedidos</h1>
      <ApiState {...history} loadingText="Consultando pedidos…" /></section>
  }

  if (id && !order) {
    return <section className="wrap simple-page order-page"><h1>Pedido indisponível</h1>
      <p>Use o navegador em que você registrou o pedido para consultá-lo.</p>
      <Link className="button primary" to="/meus-pedidos">Ver meus pedidos</Link></section>
  }

  return (
    <section className="wrap simple-page order-page">
      <h1>{order ? 'Acompanhar pedido' : 'Meus pedidos'}</h1>
      {order && state?.justOrdered === order.id && <p className="order-success motion-field" role="status">
        <Check size={18} aria-hidden="true" /> {useFixtures ? 'Pedido demonstrativo registrado neste navegador.'
          : `${orderLabel(order)} registrado no servidor.`}
      </p>}
      <p>{useFixtures ? 'Acompanhamento demonstrativo. Os pedidos registrados aqui aparecem inicialmente como recebidos.'
        : 'Confira os pedidos feitos neste navegador. Os pagamentos são registrados pela equipe no atendimento.'}</p>
      {!useFixtures && <button className="button outline" type="button" onClick={retry}>Atualizar pedidos</button>}
      <div className="checkout-grid">
        <section className="order-panel">
          {order ? (
            <>
              {!useFixtures && <p><strong>{orderLabel(order)}</strong> · {orderDate(order.createdAt)}</p>}
              <h2>{modalities[order.mode].label}{table && ` · ${table.label}`}</h2>
              {!useFixtures && <p>{order.paymentStatus
                ? `Pagamento: ${payments[order.payment]?.label ?? (order.payment === 'MIXED' ? 'Métodos mistos' : order.payment || 'Comanda')} · ${{
                  PENDING: 'Pendente', CONFIRMED: 'Confirmado', FAILED: 'Falhou', CANCELLED: 'Cancelado',
                  PARTIAL: 'Parcial', REFUNDED: 'Devolvido',
                }[order.paymentStatus] ?? 'A consultar'}`
                : 'Pagamento no fechamento da comanda.'}</p>}
              <Timeline mode={order.mode} status={order.status} fulfillmentPhase={order.fulfillmentPhase} />
              {order.deliveredQuantity > 0 && order.deliveredQuantity < order.productionQuantity &&
                <p role="status">Entrega parcial · {order.deliveredQuantity} de {order.productionQuantity} unidades entregues.</p>}
              <div className="order-actions">
                <Link className="button outline" to="/meus-pedidos">Ver todos os pedidos</Link>
                {table && <Link className="button primary" to={`/mesa/${table.token}`}>Voltar à mesa</Link>}
                {!useFixtures && order.mode === 'DINE_IN' && <Link className="button primary" to="/mesa/atendimento">Voltar à mesa</Link>}
              </div>
            </>
          ) : (
            <>
              <h2>Pedidos neste navegador</h2>
              {orders.length ? <ul className="order-lines">{orders.map((entry) => (
                <li key={entry.id}><Link to={`/meus-pedidos/${entry.id}`}>{orderLabel(entry)}{!useFixtures && entry.createdAt && ' · ' + orderDate(entry.createdAt)}</Link>
                  <strong>{formatPrice(entry.totalCents / 100)}</strong></li>
              ))}</ul> : <p>{useFixtures ? 'Nenhum pedido demonstrativo por aqui ainda.' : 'Nenhum pedido neste navegador. Abra o cardápio para fazer seu pedido.'}</p>}
              <Link className="button primary" to="/#cardapio">Ver cardápio</Link>
            </>
          )}
        </section>
        {order ? <OrderSummary quote={order} mode={order.mode} /> : useFixtures && (
          <section className="order-panel">
            <h2>Prévia das etapas</h2>
            <label className="order-field">Modalidade da prévia
              <select value={previewMode} onChange={(event) => {
                setPreviewMode(event.target.value)
                setPreviewStatus('RECEIVED')
              }}>
                {Object.entries(modalities).filter(([, option]) => option.enabled).map(([value, option]) =>
                  <option key={value} value={value}>{option.label}</option>)}
              </select>
            </label>
            <label className="order-field">Estado da prévia
              <select value={previewStatus} onChange={(event) => setPreviewStatus(event.target.value)}>
                {[...orderProgress(previewMode), ['CANCELED', 'Cancelado']].map(([value, label]) =>
                  <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <Timeline mode={previewMode} status={previewStatus} />
          </section>
        )}
      </div>
    </section>
  )
}

