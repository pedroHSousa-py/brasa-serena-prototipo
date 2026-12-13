import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { Cart } from './Cart'
import { CartNotice } from './CartNotice'
import { ClosedOrderDialog } from './ClosedOrderDialog'
import { MobileDock } from './MobileDock'
import { Header } from './Header'
import { Footer, Home } from './Home'
import { Checkout } from './pages/Checkout'
import { Orders } from './pages/Orders'
import { ImageCredits } from './pages/ImageCredits'
import { Table, TableUnavailable } from './pages/Table'
import { findTable } from './config/ordering'
import { useCart } from './useCart'
import { tableSession } from './services/tabsApi'
import { useFixtures, useOrdering, useResource } from './useOrdering'
import './App.css'
import './pages/ordering.css'
import './motion.css'
import './mobile-store.css'

const Club = lazy(() => import('./Club').then(({ Club: Page }) => ({ default: Page })))
const loading = <section className="wrap simple-page" role="status">Carregando…</section>

function PublicSite() {
  const ordering = useOrdering()
  const { items, count, feedback, notice, prices, dispatch } = useCart(ordering.products)
  const cart = useRef(null)
  const closedOrder = useRef(null)
  const main = useRef(null)
  const { pathname, search, hash, key } = useLocation()
  const tableToken = pathname.match(/^\/mesa\/([^/]+)\/?$/)?.[1] ?? new URLSearchParams(search).get('mesa')
  const tableSessionResult = useResource(tableSession, !useFixtures && tableToken === 'atendimento' ? key : null)
  const table = useFixtures ? findTable(tableToken) : tableSessionResult.value ? { token: 'atendimento' } : null
  const productPrices = new Map(ordering.products.map((product) => [product.id, product.priceCents ?? Math.round(product.price * 100)]))
  const total = Object.entries(items).reduce((sum, [id, quantity]) =>
    sum + (productPrices.get(id) ?? prices[id]?.cents ?? 0) * quantity, 0)
  const openCart = () => { if (cart.current && !cart.current.open) cart.current.showModal() }
  const showClosed = useCallback(() => {
    if (cart.current?.open) cart.current.close()
    const dialog = closedOrder.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  useEffect(() => {
    if (ordering.orderingOpen === true && closedOrder.current.open) closedOrder.current.close()
  }, [ordering.orderingOpen])

  useEffect(() => {
    if (hash) {
      const section = document.getElementById(hash.slice(1))
      section?.focus({ preventScroll: true })
      section?.scrollIntoView()
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (pathname !== '/') main.current.focus({ preventScroll: true })
    }
  }, [pathname, hash, key])

  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Header count={count} animateCount={Boolean(feedback)} openCart={openCart} />
      <main id="conteudo" ref={main} tabIndex={-1}>
        {notice && <p className="wrap catalog-notice" role="status">{notice}</p>}
        <Routes>
          <Route path="/" element={<Home addItem={(id) => dispatch({ type: 'add', id })} decreaseItem={(id) => dispatch({ type: 'decrease', id })} items={items} ordering={ordering} />} />
          <Route path="/checkout" element={<Checkout items={items} prices={prices} ordering={ordering} openCart={openCart} showClosed={showClosed}
            onOrdered={() => dispatch({ type: 'clear' })} />} />
          <Route path="/mesa" element={<TableUnavailable />} />
          <Route path="/mesa/:token" element={<Table count={count} key={pathname} />} />
          <Route path="/clube" element={<Suspense fallback={loading}><Club /></Suspense>} />
          <Route path="/creditos-das-imagens" element={<ImageCredits />} />
          <Route path="/meus-pedidos" element={<Orders />} />
          <Route path="/meus-pedidos/:id" element={<Orders />} />
          <Route path="*" element={<section className="wrap simple-page">
            <h1>Página não encontrada</h1>
            <div className="order-actions">
              <Link className="button primary" to="/">Voltar ao início</Link>
              <Link className="button outline" to="/#cardapio">Ver cardápio</Link>
            </div>
          </section>} />
        </Routes>
      </main>
      <MobileDock count={count} total={total} openCart={openCart} table={table} clubEnabled={ordering.clubEnabled} />
      <Footer clubEnabled={ordering.clubEnabled} commercialInfo={ordering.commercialInfo} />
      <Cart dialog={cart} items={items} prices={prices} ordering={ordering} count={count}
        feedback={feedback} notice={notice} dispatch={dispatch} table={table} showClosed={showClosed} />
      <ClosedOrderDialog dialog={closedOrder} menuUrl={table ? `/?mesa=${table.token}#cardapio` : '/#cardapio'} />
      <CartNotice feedback={feedback} placement="page" />
    </>
  )
}

export default function App() {
  useEffect(() => { document.title = 'Brasa Serena' }, [])
  return <PublicSite />
}
