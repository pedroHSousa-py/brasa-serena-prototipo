import { useEffect, useState } from 'react'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { ThemePicker } from './Theme'

import { BrandLogo } from './BrandLogo'

export function Header({ count, animateCount, openCart }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  useEffect(() => {
    const updateHeader = () => setCompact(window.scrollY > 56)
    updateHeader()
    window.addEventListener('scroll', updateHeader, { passive: true })
    return () => window.removeEventListener('scroll', updateHeader)
  }, [])

  return (
    <header className={compact ? 'site-header compact' : 'site-header'}>
      <div className="wrap header-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <BrandLogo size={144} alt="Brasa Serena" />
          <span className="mobile-wordmark" aria-hidden="true">Brasa Serena</span>
        </Link>
        <nav id="site-nav" className={menuOpen ? 'nav open' : 'nav'} aria-label="Navegação principal">
          <NavLink to="/" end onClick={closeMenu}>Início</NavLink>
          <Link to="/#cardapio" onClick={closeMenu}>Cardápio</Link>
          <Link to="/#sobre" onClick={closeMenu}>Sobre nós</Link>
          <NavLink to="/meus-pedidos" onClick={closeMenu}>Meus pedidos</NavLink>
        </nav>
        <button className={count ? "cart-button has-items" : "cart-button"} type="button" onClick={() => { closeMenu(); openCart() }}
          aria-haspopup="dialog" aria-label={`Minha Brasa, ${count} ${count === 1 ? 'item' : 'itens'}`}>
          <ShoppingBag size={19} aria-hidden="true" /> <span>Minha Brasa</span>
          <strong><span key={count} className={animateCount ? 'count-change' : undefined}>{count}</span></strong>
        </button>
        <ThemePicker />
        <button type="button" className="menu-toggle icon-button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-controls="site-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
    </header>
  )
}
