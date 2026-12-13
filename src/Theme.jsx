import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun, SunMoon } from 'lucide-react'
import { useLocation } from 'react-router-dom'

const choices = [
  { id: 'light', label: 'Claro', Icon: Sun },
  { id: 'dark', label: 'Escuro', Icon: Moon },
  { id: 'auto', label: 'Automático', Icon: Monitor },
]
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const { pathname } = useLocation()
  const { keyFor, read, apply, normalize } = window.brasaTheme
  const storageKey = keyFor(pathname)
  const [preferences, setPreferences] = useState({})
  const mode = preferences[storageKey] ?? read(storageKey)

  useLayoutEffect(() => { apply(mode) }, [apply, mode])

  useEffect(() => {
    function synchronize(event) {
      if (event.storageArea !== localStorage) return
      if (event.key === null) setPreferences({})
      else if (event.key.startsWith('brasa:theme:')) {
        setPreferences((current) => ({ ...current, [event.key]: normalize(event.newValue) }))
      }
    }
    window.addEventListener('storage', synchronize)
    return () => window.removeEventListener('storage', synchronize)
  }, [normalize])

  function choose(next) {
    const value = normalize(next)
    apply(value)
    setPreferences((current) => ({ ...current, [storageKey]: value }))
    try { localStorage.setItem(storageKey, value) } catch { /* O tema continua aplicado nesta página. */ }
  }

  return <ThemeContext.Provider value={{ mode, choose }}>{children}</ThemeContext.Provider>
}

export function ThemePicker() {
  const { mode, choose } = useContext(ThemeContext)
  const [open, setOpen] = useState(false)
  const popup = useRef(null)
  const trigger = useRef(null)
  const optionsId = useId()
  const selected = choices.find(({ id }) => id === mode)
  const Icon = mode === 'auto' ? SunMoon : selected.Icon

  useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!popup.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function close() {
    setOpen(false)
    trigger.current.focus()
  }

  return <div className="theme-picker" ref={popup} onKeyDown={(event) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <button type="button" className="theme-trigger" ref={trigger} aria-label={`Tema: ${selected.label}`}
      title={`Tema: ${selected.label}`} aria-expanded={open} aria-controls={optionsId} onClick={() => setOpen(!open)}>
      <Icon size={19} aria-hidden="true" />
    </button>
    <ul className="theme-options" id={optionsId} aria-label="Opções de tema" hidden={!open}>
      {choices.map(({ id, label, Icon }) => <li key={id}>
        <button type="button" className="theme-option" aria-pressed={id === mode} onClick={() => {
          choose(id)
          close()
        }}>
          <Icon size={17} aria-hidden="true" /> {label} {id === mode && <Check size={16} aria-hidden="true" />}
        </button>
      </li>)}
    </ul>
  </div>
}
