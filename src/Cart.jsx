import { useRef, useState } from 'react'
import { Flame, Minus, Plus, Trash2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatPrice } from './catalog'
import { ThemePicker } from './Theme'
import { useFixtures } from './useOrdering'
import { CartNotice } from './CartNotice'
import { Photo } from './Photo'
import { productImage } from './images'
import { maxQuantity } from './useCart'

export function Cart({ dialog, items, prices, ordering, count, feedback, notice, dispatch, table, showClosed }) {
  const closeButton = useRef(null)
  const keepItems = useRef(null)
  const clearButton = useRef(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const navigate = useNavigate()
  const lines = Object.keys(items).map((id) => {
    const product = ordering.products.find((entry) => entry.id === id)
    return { id, name: product?.name ?? prices[id]?.name ?? id, beverage: product?.beverage, photo: product && productImage(product),
      available: Boolean(product && product.available !== false),
      cents: product ? product.priceCents ?? Math.round(product.price * 100) : prices[id]?.cents,
      changed: Boolean(product && prices[id] && prices[id].cents !== (product.priceCents ?? Math.round(product.price * 100))),
    }
  })
  const subtotal = lines.reduce((sum, product) => sum + (product.cents ?? 0) * items[product.id], 0)
  const blocked = lines.some((line) => !line.available)
  const pendingAdjustments = blocked || (ordering.modalities.DELIVERY?.enabled && ordering.deliveryFeeCents !== 0)

  function change(type, id) {
    if (type === 'remove' || (type === 'decrease' && items[id] === 1)) closeButton.current.focus()
    dispatch({ type, id })
  }

  function startConfirmation() {
    setConfirmClear(true)
    requestAnimationFrame(() => keepItems.current?.focus())
  }

  function cancelConfirmation() {
    setConfirmClear(false)
    requestAnimationFrame(() => clearButton.current?.focus())
  }

  function clearCart() {
    closeButton.current.focus()
    setConfirmClear(false)
    dispatch({ type: 'clear' })
  }

  return (
    <dialog ref={dialog} className="cart-dialog" aria-labelledby="cart-title" onClose={() => setConfirmClear(false)}>
      <div className="cart-panel">
        <header className="cart-heading">
          <div>
            <h2 id="cart-title"><Flame aria-hidden="true" /> Minha Brasa</h2>
            <p>{count} {count === 1 ? 'item' : 'itens'} na Minha Brasa</p>
          </div>
          <div className="cart-heading-actions">
            <ThemePicker />
            <form method="dialog"><button ref={closeButton} className="icon-button" aria-label="Fechar Minha Brasa"><X aria-hidden="true" /></button></form>
          </div>
        </header>
        <div className="cart-body">
          {ordering.orderingOpen === false && <div className="closed-order-notice" role="status">
            <strong>Expediente fechado</strong>
            <p>Adicione itens à Minha Brasa agora e envie o pedido quando o expediente abrir.</p>
          </div>}
          {notice && <p className="cart-demo">{notice}</p>}
          {lines.length > 0 ? (
            <>
              <p className="cart-demo">{useFixtures ? 'Produtos e preços demonstrativos. Fotos ilustrativas.' : 'Algumas fotos são ilustrativas.'}</p>
              <ul className="cart-items">
                {lines.map(({ id, name, cents, beverage, available, changed, photo }) => (
                  <li key={id} aria-label={name}>
                    <Photo file={photo} alt="" className={beverage ? 'cart-photo beverage' : 'cart-photo'}><Flame aria-hidden="true" /></Photo>
                    <div className="cart-item-details">
                      <div className="cart-line"><strong>{name}</strong><strong>{cents === undefined ? '—' : formatPrice(cents * items[id] / 100)}</strong></div>
                      <p className="unit-price">{cents !== undefined && `${formatPrice(cents / 100)} por unidade`}</p>
                      {!available && <p className="unit-price">{ordering.error || ordering.loading ? 'Disponibilidade a confirmar' : 'Produto indisponível'}</p>}
                      {changed && <p className="unit-price">Preço atualizado desde a inclusão na Minha Brasa.</p>}
                      <div className="cart-line">
                        <div className="quantity">
                          <button className="icon-button" type="button" aria-label={`Diminuir quantidade de ${name}`} onClick={() => change('decrease', id)}><Minus size={16} aria-hidden="true" /></button>
                          <span aria-label="Quantidade"><span key={items[id]} className={feedback?.id === id ? 'count-change' : undefined}>{items[id]}</span></span>
                          <button className="icon-button" type="button" aria-label={`Aumentar quantidade de ${name}`} disabled={!available || items[id] >= maxQuantity} onClick={() => change('add', id)}><Plus size={16} aria-hidden="true" /></button>
                        </div>
                        <button className="icon-button remove-button" type="button" title="Remover produto" aria-label={`Remover ${name}`} onClick={() => change('remove', id)}>
                          <Trash2 size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="cart-empty">
              <Flame aria-hidden="true" />
              <h3>Sua brasa ainda está vazia!</h3>
              <p>Escolha seus itens no cardápio.</p>
            </div>
          )}
        </div>
        <footer className="cart-summary">
          <p className="cart-total" aria-live="polite"><strong>{pendingAdjustments ? 'Subtotal' : 'Total'}</strong><strong>{formatPrice(subtotal / 100)}</strong></p>
          {confirmClear ? (
            <div className="cart-confirm" role="group" aria-label="Confirmar limpeza da Minha Brasa">
              <p>Remover todos os produtos da Minha Brasa?</p>
              <div>
                <button ref={keepItems} className="button outline" type="button" onClick={cancelConfirmation}>Manter itens</button>
                <button className="button primary" type="button" onClick={clearCart}>Sim, limpar</button>
              </div>
            </div>
          ) : (
            <>
              {count > 0 && <button ref={clearButton} className="clear-button" type="button" onClick={startConfirmation}>Limpar Minha Brasa</button>}
              {count > 0 && <button className="button primary" type="button" disabled={blocked && ordering.orderingOpen !== false} onClick={() => {
                if (ordering.orderingOpen === false) { showClosed(); return }
                dialog.current.close()
                navigate(table ? `/checkout?mesa=${table.token}` : '/checkout')
              }}>Finalizar pedido</button>}
              <button className={`button ${count ? 'outline' : 'primary'}`} type="button" onClick={() => {
                dialog.current.close()
                navigate(table ? `/?mesa=${table.token}#cardapio` : '/#cardapio')
              }}>{count > 0 ? 'Continuar escolhendo' : 'Adicionar produtos'}</button>
            </>
          )}
        </footer>
      </div>
      <CartNotice feedback={feedback} placement="drawer" />
    </dialog>
  )
}
