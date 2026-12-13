import { useRef } from 'react'
import { Home, Menu, ReceiptText, ShoppingBag, Utensils, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { formatPrice } from './catalog'

export function MobileDock({ count, total, openCart, table, clubEnabled }) {
  const { pathname, hash } = useLocation()
  const more = useRef(null)
  const menuURL = table ? '/?mesa=' + table.token + '#cardapio' : '/#cardapio'
  const ordersActive = pathname.startsWith('/meus-pedidos')
  const menuActive = hash === '#cardapio' || hash === '#categorias' || pathname.startsWith('/mesa')
  return <>
    <div className="mobile-dock">
      {count > 0 && <button type="button" className="mobile-brasa" onClick={openCart}
        aria-label={`Minha Brasa, ${count} ${count === 1 ? 'item' : 'itens'}`} aria-haspopup="dialog" aria-describedby="mobile-brasa-total">
        <ShoppingBag size={19} aria-hidden="true" />
        <span>Minha Brasa · {count} {count === 1 ? 'item' : 'itens'}</span>
        <strong id="mobile-brasa-total">{formatPrice(total / 100)}</strong>
      </button>}
      <nav aria-label="Navegação inferior">
        <Link to="/" aria-current={pathname === '/' && !hash ? 'page' : undefined}><Home aria-hidden="true" />Início</Link>
        <Link to={menuURL} aria-current={menuActive ? 'page' : undefined}><Utensils aria-hidden="true" />Cardápio</Link>
        <Link to="/meus-pedidos" aria-current={ordersActive ? 'page' : undefined}><ReceiptText aria-hidden="true" />Pedidos</Link>
        <button type="button" aria-haspopup="dialog" onClick={() => more.current.showModal()}><Menu aria-hidden="true" />Mais</button>
      </nav>
    </div>
    <dialog ref={more} className="product-details mobile-more" aria-label="Mais opções">
      <header><h2>Mais</h2><button type="button" className="icon-button" aria-label="Fechar mais opções"
        onClick={() => more.current.close()}><X aria-hidden="true" /></button></header>
      <Link to="/#sobre" onClick={() => more.current.close()}>Sobre nós</Link>
      <Link to="/creditos-das-imagens" onClick={() => more.current.close()}>Créditos das imagens</Link>
      {clubEnabled && <Link to="/clube" onClick={() => more.current.close()}>Clube da Brasa</Link>}
    </dialog>
  </>
}
