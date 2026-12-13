import { useId } from 'react'
import { Plus, X } from 'lucide-react'
import { formatPrice, maxQuantity } from './catalog'
import { MenuQuantity } from './MenuQuantity'
import { Photo } from './Photo'
import { productImage } from './images'

export function ProductDetails({ dialog, open, variant, icon: Icon, items, add, decrease, onClose }) {
  const titleId = useId()
  const { product, choices, label } = variant
  const quantity = items[product.id] ?? 0
  return <dialog ref={dialog} onClose={onClose} className="product-details" aria-labelledby={titleId}>
    {open && <>
      <header>
        <h2 id={titleId}>{choices.length > 1 ? label : product.name}</h2>
        <button className="icon-button" type="button" aria-label="Fechar detalhes" onClick={() => dialog.current.close()}><X aria-hidden="true" /></button>
      </header>
      <Photo file={productImage(product)} alt="" eager className={`product-photo${product.beverage ? ' beverage' : ''}`}>
        <span className="photo-placeholder" aria-hidden="true"><Icon /></span>
      </Photo>
      {product.description && <p>{product.description}</p>}
      {choices.length > 1 && <fieldset>
        <legend>{product.presentation?.brand ? 'Escolha a embalagem' : 'Escolha o tamanho'}</legend>
        {choices.map((entry) => <label key={entry.id} className="product-choice">
          <input type="radio" name={titleId} checked={entry.id === product.id} onChange={() => variant.choose(entry.id)} />
          <span>{entry.presentation?.option ?? entry.name}
            {entry.weightGrams && <small>aprox. {entry.weightGrams} g</small>}
            {entry.available === false && <small>Indisponível</small>}</span>
          <strong>{formatPrice(entry.price)}</strong>
        </label>)}
      </fieldset>}
      {choices.length === 1 && product.weightGrams && <small>aprox. {product.weightGrams} g</small>}
      {quantity > 0 ? <MenuQuantity product={product} quantity={quantity} add={add} decrease={decrease} />
        : <button type="button" className="button primary" disabled={product.available === false || quantity >= maxQuantity}
        onClick={() => { add(); dialog.current.close() }}>
        <Plus size={17} aria-hidden="true" />
        Adicionar · {formatPrice(product.price)}
      </button>}
    </>}
  </dialog>
}
