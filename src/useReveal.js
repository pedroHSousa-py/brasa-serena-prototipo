import { useEffect, useRef } from 'react'

let observer
const callbacks = new WeakMap()

export function useReveal(seen, id) {
  const target = useRef(null)

  useEffect(() => {
    const element = target.current
    if (!element || seen?.current.has(id) || !window.IntersectionObserver
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    observer ??= new IntersectionObserver((entries, activeObserver) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        activeObserver.unobserve(entry.target)
        callbacks.get(entry.target)?.()
        callbacks.delete(entry.target)
      }
    }, { rootMargin: '0px 0px 12px 0px', threshold: 0.05 })

    callbacks.set(element, () => {
      seen?.current.add(id)
      element.dataset.revealed = 'true'
    })
    observer.observe(element)
    return () => {
      observer.unobserve(element)
      callbacks.delete(element)
    }
  }, [seen, id])

  return target
}
