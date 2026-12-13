import { Minus, Plus } from 'lucide-react'
import { maxQuantity } from './catalog'

export function MenuQuantity({ product, quantity, add, decrease }) {
  return <div className="menu-quantity" role="group" aria-label={`Quantidade de ${product.name}`}>
    <button type="button" aria-label={`Diminuir ${product.name}`} onClick={decrease}><Minus size={16} aria-hidden="true" /></button>
    <span>{quantity}</span>
    <button type="button" aria-label={`Aumentar ${product.name}`} onClick={add}
      disabled={product.available === false || quantity >= maxQuantity}><Plus size={16} aria-hidden="true" /></button>
  </div>
}
