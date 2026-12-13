import { useRef, useState } from 'react'
import { api } from './services/api'
import './beta.css'

export const betaMode = import.meta.env.MODE === 'beta'

export function BetaBanner() {
  const dialog = useRef(null)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (pending) return
    setPending(true)
    setMessage('')
    try {
      await api('/beta/feedback', { method: 'POST', body: Object.fromEntries(new FormData(form)) })
      form.reset()
      setMessage('Feedback enviado. Obrigado!')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setPending(false)
    }
  }

  return <>
    <div className="beta-notice">
      <p><strong>Beta — Ambiente de testes</strong> · Pedidos e pagamentos fictícios</p>
      <button type="button" onClick={() => { setMessage(''); dialog.current.showModal() }}>Enviar feedback</button>
    </div>
    <dialog ref={dialog} className="beta-dialog" aria-labelledby="beta-feedback-title">
      <h2 id="beta-feedback-title">Feedback da beta</h2>
      <p>Conte o que aconteceu sem incluir nomes, contatos ou dados de pagamento.</p>
      <form onSubmit={submit}>
        <label>Tipo<select name="kind" defaultValue="general">
          <option value="general">Comentário</option>
          <option value="suggestion">Sugestão</option>
          <option value="bug">Problema ou bug</option>
        </select></label>
        <label>Mensagem<textarea name="message" required minLength={5} maxLength={600} rows={4} /></label>
        <button type="submit" disabled={pending}>{pending ? 'Enviando…' : 'Enviar'}</button>
        <p role="status">{message}</p>
      </form>
      <form method="dialog"><button type="submit">Fechar</button></form>
    </dialog>
  </>
}
