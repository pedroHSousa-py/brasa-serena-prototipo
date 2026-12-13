import { operationKey } from './services/operationKey'
import { useRef, useState } from 'react'
import { Award, Gift, History, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from './services/api'
import { useResource } from './useOrdering'
import './club.css'

const code = ({ number, daily_number }) => daily_number ? 'Pedido ' + String(daily_number).padStart(2, '0') : 'PDP-' + String(number).padStart(6, '0')
const formatDate = (value) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza' }).format(new Date(value))

export function Club() {
  const config = useResource(() => api('/club'), 'club-config')
  const [page, setPage] = useState(1)
  const account = useResource(() => api('/club/account?page=' + page),
    config.value?.authenticated ? 'club-account-' + page : null)
  const [panel, setPanel] = useState('login')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const keys = useRef(new Map())
  const operation = useRef(false)
  async function act(path, body, key) {
    if (operation.current) return
    operation.current = true
    setBusy(true)
    setMessage('')
    try {
      await api(path, { method: 'POST', body, ...(key ? { headers: { 'Idempotency-Key': key } } : {}) })
      if (key) {
        keys.current.delete(path)
        setMessage('Resgate registrado. Apresente o código à equipe.')
      }
      setPanel('login')
      config.retry()
      account.retry()
    } catch (error) { setMessage(error.message) }
    finally { setBusy(false); operation.current = false }
  }
  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (panel === 'erase' && !form.has('confirm')) return
    const body = panel === 'erase' ? { password } : panel === 'password' ? { password, new_password: form.get('new_password') } :
      { username: form.get('username'), password, ...(panel === 'register' ? { consent: form.has('consent') } : {}) }
    return act('/club/' + panel, body)
  }
  async function exportData() {
    setBusy(true)
    setMessage('')
    try {
      const pages = []
      for (let current = 1; ; current += 1) {
        const record = await api('/club/account?page=' + current)
        delete record.rewards
        delete record.rules
        pages.push(record)
        if (!record.more) break
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(pages, null, 2)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'meus-dados-clube.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) { setMessage(error.message) } finally { setBusy(false) }
  }
  const logged = config.value?.authenticated
  const value = account.value
  return <section className="wrap simple-page club">
    <header><Award size={32} aria-hidden="true" /><h1>Clube da Brasa</h1><Link to="/#cardapio">Voltar ao cardápio</Link></header>
    {config.loading && !config.value && <p role="status">Carregando…</p>}
    {config.error && <div role="alert">{config.error.message} <button onClick={config.retry}>Tentar novamente</button></div>}
    {config.value && !config.value.enabled && <p>O Clube da Brasa está desativado.</p>}
    {message && <p className="club-notice" role="status">{message}</p>}
    {config.value?.enabled && !logged && <section className="club-card">
      <h2>{panel === 'register' ? 'Criar conta' : 'Entrar'}</h2>
      <form key={panel} onSubmit={submit}>
        <label>Usuário<input name="username" autoComplete="username" required minLength={3} maxLength={80} pattern="[a-zA-Z0-9_.\-]+" /></label>
        <label>Senha<input name="password" type="password" required minLength={12} maxLength={256}
          autoComplete={panel === 'register' ? 'new-password' : 'current-password'} /></label>
        {panel === 'register' && <><p className="club-rules">{config.value.rules}</p>
          <label className="club-check"><input type="checkbox" name="consent" required /> Li as regras e aceito vincular os pedidos feitos com esta conta aos meus pontos. Posso sair do programa e solicitar a exclusão da conta.</label></>}
        <button className="club-primary" disabled={busy}>{busy ? 'Aguarde…' : panel === 'register' ? 'Criar conta' : 'Entrar'}</button>
      </form>
      {config.value.enabled && <button onClick={() => setPanel(panel === 'register' ? 'login' : 'register')}>
        {panel === 'register' ? 'Já tenho conta' : 'Quero criar uma conta'}</button>}
    </section>}
    {logged && account.error && <div role="alert">{account.error.message} <button onClick={account.retry}>Tentar novamente</button></div>}
    {logged && value && <>
      <section className="club-card club-summary"><div><h2>Meu saldo</h2><strong>{value.balance} pontos</strong>
        <p>{value.rewards.length ? Math.max(0, value.rewards[0].points - value.balance) + ' pontos até a primeira recompensa.' : 'Sem recompensa disponível no momento.'}</p></div>
        <button disabled={busy} onClick={() => act('/club/logout')}>Sair</button></section>
      {value.rules && <details className="club-card"><summary>Consultar regras</summary><p className="club-rules">{value.rules}</p></details>}
      {value.rewards.length > 0 && <section className="club-card"><h2><Gift size={20} /> Recompensas</h2>
        <ul>{value.rewards.map((reward) => <li key={reward.id}><div><strong>{reward.name}</strong><p>{reward.description} · {reward.points} pontos</p></div>
          <button disabled={busy || value.balance < reward.points} onClick={() => {
            const path = '/club/rewards/' + reward.id + '/redeem'
            if (!keys.current.has(path)) keys.current.set(path, operationKey())
            act(path, undefined, keys.current.get(path))
          }}>Resgatar</button></li>)}</ul>
      </section>}
      <section className="club-card"><h2><History size={20} /> Pedidos, resgates e pontos</h2>
        <details open><summary>Pedidos vinculados</summary><ul>{value.orders.map((order) =>
          <li key={order.number}><strong>{code(order)}</strong><span>{formatDate(order.created_at)} · {order.credited} pontos</span></li>)}</ul>
          {!value.orders.length && <p>Sem pedidos vinculados nesta página.</p>}</details>
        <details><summary>Extrato de pontos</summary><ul>{value.history.map((row, i) =>
          <li key={i}><span>{formatDate(row.created_at)} · {row.name || code(row)}</span><strong>{row.delta > 0 ? '+' : ''}{row.delta} pontos</strong></li>)}</ul></details>
        <details><summary>Resgates</summary><ul>{value.redemptions.map((row) =>
          <li key={row.id}><div><strong>{row.name}</strong><p>{row.fulfilled_at ? 'Entregue' : 'Aguardando entrega'}</p><code>{row.id}</code></div></li>)}</ul></details>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button> <button disabled={!value.more} onClick={() => setPage(page + 1)}>Mais</button>
      </section>
      <section className="club-card"><h2><ShieldCheck size={20} /> Minha conta</h2>
        <button disabled={busy} onClick={exportData}>Baixar meus dados</button>{' '}
        <button disabled={busy} onClick={() => setPanel('password')}>Alterar senha</button>{' '}
        <button disabled={busy} onClick={() => setPanel('erase')}>Excluir conta</button>
        {['erase', 'password'].includes(panel) && <form key={panel} onSubmit={submit}>
          <label>Senha atual<input name="password" type="password" required minLength={12} autoComplete="current-password" /></label>
          {panel === 'erase' ? <label className="club-check"><input type="checkbox" name="confirm" required /> Confirmo o encerramento da minha conta e a perda do saldo do Club.</label> :
            <label>Nova senha<input name="new_password" type="password" required minLength={12} maxLength={256} autoComplete="new-password" /></label>}
          <button disabled={busy}>Confirmar</button><button type="button" onClick={() => setPanel('login')}>Voltar</button>
        </form>}
      </section>
    </>}
  </section>
}
