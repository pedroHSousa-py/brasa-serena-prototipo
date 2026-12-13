import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { categories, products } from './catalog'
import { modalities } from './config/ordering'
import { loadCatalog } from './services/catalogApi'
import { loadSettings } from './services/settingsApi'

// Protótipo: sempre usa o catálogo e os serviços demonstrativos, sem servidor.
export const useFixtures = true

export function useResource(load, key, { retainOnError = false } = {}) {
  const [result, setResult] = useState({ key: null, value: null, error: null })
  const [attempt, setAttempt] = useState(0)
  const latestLoad = useEffectEvent(load)
  const retry = useCallback(() => setAttempt((previous) => previous + 1), [])
  useEffect(() => {
    if (key === null) return
    let active = true
    const request = latestLoad()
    request.then(
      (value) => { if (active) setResult({ key, attempt, value, error: null }) },
      (error) => {
        if (active) setResult((last) => ({
          key, attempt, value: retainOnError && last.key === key ? last.value : null, error,
        }))
      },
    )
    return () => { active = false }
  }, [key, attempt, retainOnError])

  const current = key !== null && result.key === key && result.attempt === attempt
  return {
    value: key !== null && result.key === key ? result.value : null,
    error: current ? result.error : null,
    loading: key !== null && !current,
    retry,
  }
}

export function useOrdering() {
  const catalog = useResource(loadCatalog, useFixtures ? null : 'catalog', { retainOnError: true })
  const settings = useResource(loadSettings, useFixtures ? null : 'settings', { retainOnError: true })
  const { retry } = catalog
  const { retry: refreshSettings } = settings
  useEffect(() => {
    if (useFixtures) return
    const updateSettings = () => { if (document.visibilityState === 'visible') refreshSettings() }
    const updateCatalog = () => { if (document.visibilityState === 'visible') retry() }
    const settingsTimer = setInterval(updateSettings, 15000)
    const catalogTimer = setInterval(updateCatalog, 60000)
    document.addEventListener('visibilitychange', updateSettings)
    document.addEventListener('visibilitychange', updateCatalog)
    return () => {
      clearInterval(settingsTimer)
      clearInterval(catalogTimer)
      document.removeEventListener('visibilitychange', updateSettings)
      document.removeEventListener('visibilitychange', updateCatalog)
    }
  }, [retry, refreshSettings])
  if (useFixtures) return { products, categories, modalities, orderingOpen: true, options: {}, refreshSettings }
  return { products: [], categories: [], modalities: {}, ...catalog.value, ...settings.value,
    loading: catalog.loading && !catalog.value, error: catalog.error, retry,
    options: { loading: settings.loading && !settings.value, error: settings.value ? null : settings.error, retry: refreshSettings },
    refreshSettings }
}

