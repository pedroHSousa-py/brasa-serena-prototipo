import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { formatPrice } from '../catalog'
import { findTable, payments, tables } from '../config/ordering'
import { betaMode } from '../Beta'
import { ApiState } from '../ApiState'
import { quoteOrder, submitOrder } from '../services/orders'
import { clearOrderAttempt, getQuote, isClosedOrderError, orderAttempt, placeOrder } from '../services/ordersApi'
import { tableSession } from '../services/tabsApi'
import { useFixtures, useResource } from '../useOrdering'
import { formatBrazilianPhone, formatDecimalMoney } from '../services/formats'
import { OrderSummary } from './OrderSummary'

function Field({ label, name, required = false, error, format, ...input }) {
  const id = 'checkout-' + name
  return <div className="order-field-group"><label className="order-field" htmlFor={id}>{label}{!required && <small> (opcional)</small>}</label>
    <input id={id} name={name} required={required} maxLength={120} aria-invalid={Boolean(error)}
      aria-describedby={error ? id + '-error' : undefined} {...input}
      onBlur={format ? (event) => { event.currentTarget.value = format(event.currentTarget.value) } : undefined} />
    {error && <p id={id + '-error'} className="checkout-field-error" role="alert">{error}</p>}
  </div>
}

export function Checkout({ items, prices, ordering, openCart, showClosed, onOrdered }) {
  const [params] = useSearchParams()
  const tableToken = params.get('mesa')
  const [selectedMode, setSelectedMode] = useState(null)
  const session = useResource(tableSession, !useFixtures && (tableToken === 'atendimento' || selectedMode === 'DINE_IN') ? 'table' : null)
  const table = useFixtures ? findTable(tableToken) : session.value && { ...session.value, token: 'atendimento' }
  const { modalities } = ordering
  const firstMode = Object.keys(modalities).find((key) => modalities[key].enabled)
  const mode = tableToken && table ? 'DINE_IN' : selectedMode ?? firstMode
  const [payment, setPayment] = useState('')
  const [error, setError] = useState('')
  const [fields, setFields] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)
  const [accepted, setAccepted] = useState(null)
  const navigate = useNavigate()
  const hasItems = Object.keys(items).length > 0
  const { options, refreshSettings, orderingOpen } = ordering
  const canQuote = !useFixtures && orderingOpen !== false && mode && modalities[mode]?.enabled && hasItems
    && (!tableToken || table) && (mode !== 'DINE_IN' || table)
  const official = useResource(() => getQuote(items, mode), canQuote ? JSON.stringify([items, mode, table?.id]) : null)
  const { retry: refreshQuote } = official
  const quoteRejectedAsClosed = isClosedOrderError(official.error)
  const closed = orderingOpen === false || quoteRejectedAsClosed
  const quote = useFixtures ? quoteOrder(items, mode) : official.value
  const needsAgeConfirmation = ordering.products.some(({ id, alcoholic }) => alcoholic && items[id] > 0)
  const changed = !useFixtures && quote?.lines.some((line) => prices[line.id] && prices[line.id].cents !== line.unitCents)
  const reviewRequired = changed && accepted !== quote?.signature

  useEffect(() => {
    if (quoteRejectedAsClosed) refreshSettings()
  }, [quoteRejectedAsClosed, refreshSettings])

  useEffect(() => {
    if (orderingOpen === false) refreshQuote()
  }, [orderingOpen, refreshQuote])

  useEffect(() => {
    if (closed && hasItems && !submitting) showClosed()
  }, [closed, hasItems, submitting, showClosed])

  async function handleSubmit(event) {
    event.preventDefault()
    if (closed || pending.current || !quote || official.loading || official.error || reviewRequired) return
    setError('')
    setFields({})
    const form = event.currentTarget
    function invalid(name, text) {
      setFields({ [name]: text })
      form.elements.namedItem(name)?.focus()
    }
    const details = Object.fromEntries(
      Array.from(new FormData(event.currentTarget), ([key, value]) => [key, value.trim()]),
    )

    if (mode !== 'DINE_IN' && !betaMode) {
      if (details.name.length < 2) {
        invalid('name', 'Informe seu nome para identificarmos o pedido.')
        return
      }
      if (!/^[0-9 ()+.-]+$/.test(details.whatsapp) || !/^\d{10,11}$/.test(details.whatsapp.replace(/\D/g, ''))) {
        invalid('whatsapp', 'Informe seu nome e um WhatsApp com DDD (10 ou 11 dígitos).')
        return
      }
    }
    if (mode === 'DELIVERY' && (!details.address || !details.number || !details.district)) {
      setError('Preencha endereço, número e bairro.')
      return
    }
    if (mode !== 'DINE_IN' && payment === 'CASH' && details.change) {
      const validMoney = /^\d{1,7}(?:[,.]\d{1,2})?$/.test(details.change)
      const cashCents = Math.round(Number(details.change.replace(',', '.')) * 100)
      if (!validMoney || cashCents < quote.totalCents) {
        invalid('change', `Informe em Troco para um valor em reais de pelo menos ${formatPrice(quote.totalCents / 100)}.`)
        return
      }
    }

    pending.current = true
    setSubmitting(true)
    try {
      const payload = { items, mode, tableToken: table?.token ?? details.table, payment,
        ageConfirmed: details.ageConfirmation === 'on', details }
      const order = useFixtures ? await submitOrder(payload) : await placeOrder({
        ...payload, key: orderAttempt(items, mode, table?.id), signature: quote.signature,
      })
      if (!useFixtures) clearOrderAttempt()
      onOrdered()
      navigate(`/meus-pedidos/${order.id}`, { replace: true, state: { justOrdered: order.id } })
    } catch (failure) {
      if (isClosedOrderError(failure)) {
        showClosed()
        refreshSettings()
      } else {
        setError(!useFixtures && failure.status === 0
          ? `${failure.message} Você pode repetir este envio ou conferir Meus pedidos.` : failure.message)
      }
      if (!useFixtures && failure.status === 409) official.retry()
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return (
    <section className="wrap simple-page order-page">
      <h1>Finalizar pedido</h1>
      <p>{useFixtures ? 'Ambiente demonstrativo. O pedido fica neste navegador e nenhuma cobrança será realizada.'
        : betaMode ? 'Confira os itens. O pedido e a forma de pagamento são fictícios.'
        : 'Confira os itens e escolha como pagar no atendimento. Ao confirmar, a equipe recebe seu pedido.'}</p>
      {closed && <p className="order-error" role="status">O estabelecimento está com o expediente fechado e ainda não está recebendo pedidos. A Minha Brasa continua salva.</p>}
      {options.loading || options.error ? <ApiState {...options} loadingText="Carregando opções do pedido…" />
        : ordering.loading || ordering.error ? <ApiState {...ordering} loadingText="Carregando cardápio…" />
        : session.loading || session.error ? <ApiState {...session} loadingText="Validando sessão da mesa…" />
        : tableToken !== null && (!table || !modalities.DINE_IN?.enabled) ? (
        <div className="order-panel checkout-empty"><h2>Mesa indisponível</h2><p>Chame a equipe para receber um novo QR Code da mesa.</p>
          <Link className="button primary" to="/#cardapio">Ver cardápio público</Link></div>
      ) : !hasItems ? (
        <div className="order-panel checkout-empty"><h2>Sua brasa ainda está vazia!</h2>
          <Link className="button primary" to={table ? `/?mesa=${table.token}#cardapio` : '/#cardapio'}>Ver cardápio</Link></div>
      ) : (
        <div className="checkout-grid">
          <form className="order-panel checkout-form" autoComplete="off" onSubmit={handleSubmit} aria-busy={submitting}>
            <fieldset>
              <legend>Como você quer seu pedido?</legend>
              {Object.entries(modalities).map(([value, option]) => (
                <label className="order-choice" key={value}>
                  <input type="radio" name="mode" value={value} checked={mode === value}
                    disabled={!option.enabled || Boolean(tableToken && table && value !== mode)}
                    onChange={() => { setSelectedMode(value); setError('') }} />
                  <span>{option.label}{!option.enabled && <small>Indisponível no momento</small>}</span>
                </label>
              ))}
            </fieldset>

            {mode === 'DINE_IN' ? (
              <fieldset className="motion-field" key="table">
                <legend>Identificação da mesa</legend>
                {table ? <p>{table.label}{useFixtures && ' (demonstrativa)'}</p> : useFixtures ? (
                  <label className="order-field">Mesa
                    <select name="table" defaultValue="" required>
                      <option value="" disabled>Selecione uma mesa</option>
                      {tables.map((option) => <option key={option.token} value={option.token}>{option.label}</option>)}
                    </select>
                  </label>
                ) : <p>Abra o link de atendimento fornecido para sua mesa para continuar.</p>}
                <p>O pagamento é combinado no fechamento da conta.</p>
              </fieldset>
            ) : !betaMode && (
              <fieldset className="motion-field" key="contact">
                <legend>Seus dados</legend>
                <Field label="Nome" name="name" autoComplete="name" error={fields.name} required />
                <Field label="WhatsApp com DDD" name="whatsapp" type="tel"
                  maxLength={22} autoComplete="tel-national" format={formatBrazilianPhone} error={fields.whatsapp} required />
              </fieldset>
            )}

            {mode === 'DELIVERY' && (
              <fieldset className="motion-field">
                <legend>Endereço de entrega</legend>
                <Field label="Endereço" name="address" required />
                <Field label="Número" name="number" maxLength={20} required />
                <Field label="Bairro" name="district" required />
                <Field label="Complemento" name="complement" />
                <Field label="Ponto de referência" name="reference" />
              </fieldset>
            )}

            {!betaMode && <label className="order-field">Observações <small>(opcional)</small>
              <textarea name="notes" rows="3" maxLength={300} />
            </label>}

            {mode !== 'DINE_IN' && (
              <fieldset className="motion-field">
                <legend>Pagamento</legend>
                <label className="order-field">Forma de pagamento
                  <select name="payment" value={payment} onChange={(event) => setPayment(event.target.value)} required>
                    <option value="" disabled>Selecione uma opção</option>
                    {Object.entries(payments).filter(([value, option]) => option.enabled && (useFixtures || ordering.paymentMethods?.includes(value))).map(([value, option]) =>
                      <option key={value} value={value}>{option.label}</option>)}
                  </select>
                </label>
                {payment === 'CASH' && <div className="motion-field"><Field label="Troco para (R$)" name="change" inputMode="decimal" maxLength={10} format={formatDecimalMoney} error={fields.change} /></div>}
              </fieldset>
            )}

            {error && <p key={error} className="order-error motion-field" role="alert">{error}</p>}
            {needsAgeConfirmation && (
              <fieldset className="motion-field">
                <legend>Bebidas alcoólicas</legend>
                <label className="order-choice"><input type="checkbox" name="ageConfirmation" required
                  aria-describedby="age-check-note" /> Confirmo que tenho 18 anos ou mais.</label>
                <p id="age-check-note">A idade deverá ser verificada no atendimento.</p>
              </fieldset>
            )}
            <button type="submit" className="button primary" disabled={closed || submitting || !quote || official.loading || Boolean(official.error) || reviewRequired}>
              {submitting ? <><LoaderCircle className="submit-indicator" size={18} aria-hidden="true" /> Registrando pedido…</>
                : `${mode === 'DINE_IN' ? 'Enviar para a comanda' : 'Registrar pedido'}${useFixtures ? ' (demo)' : ''}`}
            </button>
          </form>
          <div className="checkout-totals">
            {quote && <OrderSummary quote={quote} mode={mode} />}
            {!useFixtures && !closed && <ApiState {...official} loadingText="Conferindo preços e disponibilidade…" />}
            {reviewRequired && <div className="order-panel">
              <p>O preço de um ou mais itens mudou desde a inclusão na Minha Brasa. Confira os valores atualizados.</p>
              <button type="button" className="button outline" onClick={() => setAccepted(quote.signature)}>Aceitar valores atualizados</button>
            </div>}
            <button type="button" className="button outline" onClick={openCart}>Editar Minha Brasa</button>
          </div>
        </div>
      )}
    </section>
  )
}

