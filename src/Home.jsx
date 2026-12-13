import { Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Menu } from './Menu'
import { BrandLogo } from './BrandLogo'
import { Photo } from './Photo'
import { photos } from './images'
import { useReveal } from './useReveal'

export function Home({ addItem, decreaseItem, items, ordering }) {
  const aboutPhoto = useReveal()
  const aboutContent = useReveal()
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero-inner">
          <div className="hero-content">
            <p className="eyebrow"><Flame size={18} aria-hidden="true" /> Espetaria brasileira</p>
            <h1 id="hero-title"><span className="hero-desktop-title">Brasa acesa, <em>mesa cheia.</em></span>
              <span className="hero-mobile-title">Bateu a fome? <Flame aria-hidden="true" size={21} /></span></h1>
            <p className="hero-copy">Deu vontade de um espetinho na brasa? Escolha seus favoritos no cardápio.</p>
            <div className="hero-actions">
              <Link className="button primary" to="/#cardapio">Fazer meu pedido</Link>
              <Link className="button outline" to="/#categorias">Ver cardápio</Link>
            </div>
          </div>
          <figure className="hero-figure">
            <Photo file={photos.hero} alt="Espetinhos grelhados sobre o fogo" className="hero-photo" media="(min-width: 768px)" eager>
              <div className="grill-art" aria-hidden="true"><Flame /><i /><i /><i /><Flame /></div>
            </Photo>
            <figcaption>Fotografia ilustrativa</figcaption>
          </figure>
        </div>
      </section>
      <Menu addItem={addItem} decreaseItem={decreaseItem} items={items} ordering={ordering} />
      <section id="sobre" className="about" tabIndex={-1} aria-labelledby="about-title">
        <div className="wrap about-inner">
          <figure className="about-figure" ref={aboutPhoto}>
            <Photo file={photos.about} alt="Espetinhos preparados sobre brasas" className="about-photo">
              <Flame className="about-icon" aria-hidden="true" />
            </Photo>
            <figcaption>Fotografia ilustrativa</figcaption>
          </figure>
          <div className="about-content" ref={aboutContent}>
            <p className="eyebrow"><Flame size={18} aria-hidden="true" /> Brasa Serena</p>
            <h2 id="about-title">Sobre nós</h2>
            <p>O Brasa Serena é uma espetaria fictícia, criada só para demonstrar este site. A ideia é reunir gente em volta da brasa, com espetinho na mão e conversa à mesa.</p>
            <Link className="button outline" to="/#cardapio">Conheça o cardápio</Link>
          </div>
        </div>
      </section>
    </>
  )
}

export function Footer({ clubEnabled, commercialInfo = {} }) {
  const { hours, phone, address } = commercialInfo
  const phoneNumber = phone?.replace(/[^+\d]/g, '')
  return <footer className="site-footer">
    <div className="wrap footer-inner">
      <div className="footer-brand">
        <BrandLogo size={90} />
        <div><strong>Brasa Serena</strong><p>Brasa acesa, mesa cheia.</p></div>
      </div>
      <nav className="footer-nav" aria-label="Navegação do rodapé">
        <Link to="/#cardapio">Cardápio</Link>
        <Link to="/#sobre">Sobre nós</Link>
        <Link to="/meus-pedidos">Meus pedidos</Link>
        {clubEnabled && <Link to="/clube">Clube da Brasa</Link>}
        <Link to="/creditos-das-imagens">Créditos das imagens</Link>
      </nav>
      {(hours || phone || address) && <div className="footer-contact">
        <h2>Contato e funcionamento</h2>
        {hours && <p>{hours}</p>}
        {address && <p>{address}</p>}
        {phone && <p>{phoneNumber ? <a href={'tel:' + phoneNumber}>{phone}</a> : phone}</p>}
      </div>}
    </div>
  </footer>
}
