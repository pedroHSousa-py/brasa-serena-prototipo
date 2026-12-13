import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Beef, Beer, Check, CookingPot, CupSoda, Droplet, Flame, Wine, LayoutGrid, Plus, Sandwich, Search, Utensils } from 'lucide-react'
import { formatPrice, maxQuantity } from './catalog'
import { ApiState } from './ApiState'
import { MenuQuantity } from './MenuQuantity'
import { ProductDetails } from './ProductDetails'
import { Photo } from './Photo'
import { productImage } from './images'
import { BeverageFilters, VariantSelect } from './catalogVariants'
import { drinkCategories, groupProducts, matchesBeverage, useVariant } from './catalogPresentation'
import { useReveal } from './useReveal'
import { useFixtures } from './useOrdering'

const icons = { todos: LayoutGrid, espetinhos: Beef, acompanhamentos: Utensils, combos: Sandwich, cervejas: Beer, refrigerantes: CupSoda, agua: Droplet, 'especiais-brasa': Flame, 'pratos-especiais': CookingPot, destilados: Wine }
const compactLabels = { espetinhos: 'Espetos', acompanhamentos: 'Porções', 'especiais-brasa': 'Especiais',
  'pratos-especiais': 'Pratos', refrigerantes: 'Refrigerantes' }
const headings = { espetinhos: 'Favoritos da casa', combos: 'Combos em destaque' }
const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

function ProductCard({ variants, addItem, decreaseItem, items, seen, index, group }) {
  const variant = useVariant(variants)
  const { product } = variant
  const quantity = items[product.id] ?? 0
  const Icon = icons[product.category] ?? Utensils
  const file = productImage(product)
  const target = useReveal(seen, group)
  const details = useRef(null)
  const [showDetails, setShowDetails] = useState(false)
  function openDetails() {
    setShowDetails(true)
    details.current.showModal()
  }
  const add = () => addItem(product.id)

  return (
    <article ref={target} className="product" data-product={product.id} style={{ '--reveal-index': index % 4 }}>
      <Photo file={file} alt="" className={`product-photo ${product.category}${product.beverage ? ' beverage' : ''}`}>
        <span className="photo-placeholder" aria-hidden="true"><Icon /></span>
      </Photo>
      <button type="button" className="product-details-trigger" aria-haspopup="dialog"
        aria-label={`Ver detalhes de ${variant.label}`} onClick={openDetails} />
      <div className="product-content">
        <h4>{variants.length > 1 ? variant.label : product.presentation ? product.name : product.label ?? product.name}
          {!product.presentation && product.beverage && product.volumeMl && <small className="product-volume"> {product.volumeMl} ml</small>}</h4>
        <VariantSelect variant={variant} />
        {product.description && <p className="product-description">{product.description}</p>}
        <div className="product-action">
          <span className="product-price">
            <strong>{formatPrice(product.price)}</strong>
            {product.weightGrams && <small>aprox. {product.weightGrams} g</small>}
          </span>
          {quantity > 0 ? <MenuQuantity product={product} quantity={quantity} add={add}
            decrease={() => decreaseItem(product.id)} /> : <>
          <button className="add-button product-add-desktop" type="button" disabled={product.available === false || quantity >= maxQuantity}
            aria-label={`Adicionar ${product.name} à Minha Brasa`} onClick={add}>
            <Plus size={17} aria-hidden="true" /> Adicionar
          </button>
          <button className="add-button product-add-mobile" type="button"
            disabled={variants.length === 1 && (product.available === false || quantity >= maxQuantity)}
            aria-label={variants.length > 1 ? `Escolher opções de ${variant.label}` : `Adicionar ${product.name} à Minha Brasa`}
            aria-haspopup={variants.length > 1 ? 'dialog' : undefined} onClick={() => variants.length > 1 ? openDetails() : add()}>
            <Plus size={18} aria-hidden="true" />
          </button>
          </>}
        </div>
        {variants.length > 1 && quantity > 0 && <button className="product-options-mobile" type="button"
          aria-haspopup="dialog" aria-label={`Escolher opções de ${variant.label}`} onClick={openDetails}>
          {product.presentation?.option ?? product.name}
        </button>}
        <p className="product-feedback">
          {product.available === false ? 'Indisponível no momento' : quantity > 0 && <><Check size={16} aria-hidden="true" /> {quantity} na Minha Brasa{quantity === maxQuantity && ' (limite)'}</>}
        </p>
      </div>
      <ProductDetails dialog={details} open={showDetails} variant={{ ...variant, choices: variants }} icon={Icon}
        items={items} add={add} decrease={() => decreaseItem(product.id)} onClose={() => setShowDetails(false)} />
    </article>
  )
}

export function Menu({ addItem, decreaseItem, items, ordering }) {
  const { categories, products, loading, error, retry } = ordering
  const allCategories = [{ id: 'todos', label: 'Todos' }, ...categories]
  const [category, setCategory] = useState('todos')
  const [query, setQuery] = useState('')
  const [brand, setBrand] = useState('')
  const [option, setOption] = useState('')
  const official = products.some((product) => product.presentation)
  const drinkFilter = drinkCategories.has(category) && official
  const search = useRef(null)
  const filters = useRef(null)
  const menu = useRef(null)
  const results = useRef(null)
  const seen = useRef(new Set())
  const lastFilter = useRef({ category, query })
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const groups = categories
    .filter(({ id }) => category === 'todos' || id === category)
    .map(({ id, label }) => ({
      id, label,
      matches: products.filter((product) => {
        if (product.category !== id || (drinkFilter && !matchesBeverage(product, brand, option))) return false
        const searchable = normalize(`${product.name} ${product.description} ${product.presentation?.option ?? ''} ${label}`)
        return terms.every((term) => searchable.includes(term))
      }),
    }))
    .filter(({ matches }) => matches.length > 0)

  useEffect(() => {
    const bar = filters.current
    const section = menu.current
    function measure() { section.style.setProperty('--categories-height', bar.offsetHeight + 'px') }
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    measure()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const previous = lastFilter.current
    lastFilter.current = { category, query }
    if ((previous.category === category && previous.query === query)
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const element = results.current
    const style = getComputedStyle(element)
    const effect = element.animate?.([{ opacity: .82 }, { opacity: 1 }], {
      duration: Number.parseFloat(style.getPropertyValue('--motion-fast')),
      easing: style.getPropertyValue('--motion-ease').trim(),
    })
    return () => effect?.cancel()
  }, [category, query])

  function selectCategory(id) {
    const bar = filters.current
    const stickyTop = Number.parseFloat(getComputedStyle(bar).top)
    if (bar.getBoundingClientRect().top <= stickyTop + 1) {
      search.current.scrollIntoView({ block: 'start' })
    }
    setCategory(id)
    setBrand('')
    setOption('')
  }

  return (
    <section ref={menu} className="menu-section wrap" id="cardapio" tabIndex={-1} aria-labelledby="menu-title">
      <div className="menu-intro" id="categorias" tabIndex={-1}>
        <h2 id="menu-title">Cardápio</h2>
        <p>{useFixtures && 'Preços, tamanhos e porções demonstrativos, sujeitos a confirmação. '}Algumas fotografias são ilustrativas. <Link to="/creditos-das-imagens">Créditos das imagens</Link></p>
      </div>
      <p className="order-availability" role="status" data-open={ordering.orderingOpen}>
        {ordering.orderingOpen === true ? 'Aberto — Aceitando pedidos' : ordering.orderingOpen === false
          ? 'Fechado — Pedidos indisponíveis' : 'Disponibilidade dos pedidos a confirmar'}
        {ordering.orderingOpen === false && <span>Adicione itens à Minha Brasa para pedir quando o expediente abrir.</span>}
      </p>
      <label className="menu-search" ref={search}>
        <span className="sr-only">Pesquisar no cardápio</span>
        <Search size={20} aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar no cardápio…" />
      </label>
      <div className="categories" ref={filters} role="group" aria-label="Categorias do cardápio">
        {allCategories.map(({ id, label }) => {
          const Icon = icons[id] ?? Utensils
          return <button key={id} type="button" aria-label={label} aria-pressed={id === category} onClick={() => selectCategory(id)}>
            <Icon size={18} aria-hidden="true" />
            {compactLabels[id] ? <><span className="category-full">{label}</span>
              <span className="category-compact">{compactLabels[id]}</span></> : label}
          </button>
        })}
      </div>
      {drinkFilter && <BeverageFilters products={products.filter((product) => product.category === category)}
        brand={brand} option={option} onBrand={(value) => { setBrand(value); setOption('') }} onOption={setOption} />}
      <div ref={results} className="menu-results">
        {(loading || error) && <ApiState loading={loading} error={error} retry={retry} loadingText="Carregando cardápio…" />}
        {!loading && !error && groups.length === 0 && <div className="menu-empty" role="status">
          <h3>Nenhum produto encontrado</h3>
          <p>Experimente outro termo ou escolha uma categoria diferente.</p>
          <button type="button" className="button outline" onClick={() => { setQuery(''); selectCategory('todos') }}>Limpar filtros</button>
        </div>}
        {groups.map(({ id, label, matches }) => <div className="product-section" key={id}>
          <h3 className="section-title">{useFixtures ? headings[id] ?? label : label}</h3>
          <div className="product-grid">
            {[...groupProducts(matches)].map(([group, variants], index) => <ProductCard key={group} group={group}
              variants={variants} addItem={addItem} decreaseItem={decreaseItem} items={items} seen={seen} index={index} />)}
          </div>
        </div>)}
      </div>
    </section>
  )
}

