import { useEffect, useState, useCallback } from 'react'

function parse() {
  const h = window.location.hash.replace(/^#/, '') || '/'
  const [path, qs = ''] = h.split('?')
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs) }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => {
      setRoute(parse())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

const KEY = 'cs.saved'
function read() {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

// Saved props live on this device only for now (no accounts yet).
export function useSaved() {
  const [saved, setSaved] = useState(read)
  const toggle = useCallback((id) => {
    setSaved((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* storage blocked: keep in memory only */
      }
      return next
    })
  }, [])
  return [saved, toggle]
}
