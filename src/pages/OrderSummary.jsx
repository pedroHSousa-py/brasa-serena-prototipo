import { formatPrice } from '../catalog'

export function OrderSummary({ quote, mode }) {
  return (
    <section className="order-panel order-summary" aria-label="Resumo dos valores">
      <h2>Resumo do pedido</h2>
      <ul className="order-lines">
        {quote.lines.map(({ id, name, quantity, unitCents }) => (
          <li key={id}><span>{quantity} × {name}<small>{formatPrice(unitCents / 100)} por unidade</small></span>
            <strong>{formatPrice(quantity * unitCents / 100)}</strong></li>
        ))}
      </ul>
      <dl className="order-values">
        {quote.feeCents > 0 && <div><dt>Subtotal</dt><dd>{formatPrice(quote.subtotalCents / 100)}</dd></div>}
        {mode === 'DELIVERY' && <div><dt>Taxa de entrega</dt><dd>{formatPrice(quote.feeCents / 100)}</dd></div>}
        <div><dt>Total</dt><dd>{formatPrice(quote.totalCents / 100)}</dd></div>
      </dl>
    </section>
  )
}

