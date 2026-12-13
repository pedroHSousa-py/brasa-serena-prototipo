(() => {
  const prefix = 'brasa:theme:'
  const scopes = ['store', 'manager', 'kitchen', 'service']
  const normalize = (value) => value === 'light' || value === 'dark' ? value : 'auto'

  function keyFor(path) {
    const [, area, page] = path.toLowerCase().split('/')
    const scope = area === 'cozinha' ? 'kitchen'
      : area === 'manager' ? (page === 'atendimento' ? 'service' : 'manager') : 'store'
    return prefix + scope
  }

  function read(key) {
    try { return normalize(localStorage.getItem(key)) } catch { return 'auto' }
  }

  function apply(value) {
    const root = document.documentElement
    if (value === 'auto') delete root.dataset.theme
    else root.dataset.theme = value
  }

  try {
    const legacyKey = 'brasa-serena:theme'
    const legacy = localStorage.getItem(legacyKey)
    if (legacy !== null) {
      for (const scope of scopes) {
        const key = prefix + scope
        if (localStorage.getItem(key) === null) localStorage.setItem(key, normalize(legacy))
      }
      localStorage.removeItem(legacyKey)
    }
  } catch {
    // O tema automático funciona com o armazenamento bloqueado.
  }

  const base = new URL('.', document.currentScript.src).pathname
  const path = location.pathname.startsWith(base) ? location.pathname.slice(base.length - 1) : location.pathname
  apply(read(keyFor(path)))
  window.brasaTheme = { keyFor, read, apply, normalize }
})()

