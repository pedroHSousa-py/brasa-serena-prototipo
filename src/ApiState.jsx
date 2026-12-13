export function ApiState({ loading, error, retry, loadingText = 'Carregando…' }) {
  if (loading) return <p role="status">{loadingText}</p>
  if (!error) return null
  return <div className="menu-empty" role="alert">
    <p>{error.message}</p>
    {retry && <button type="button" className="button outline" onClick={retry}>Tentar novamente</button>}
  </div>
}

