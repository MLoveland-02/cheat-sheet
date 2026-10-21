import { useEffect, useState, useCallback } from 'react'
import { pickId } from './picks'

function parse() {
  const h = window.location.hash.replace(/^#/, '') || '/'
  const [path, qs = ''] = h.split('?')
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs) }
}

// Loads a lazy data file. undefined = still loading, null = not available.
export function useLoaded(loader) {
  const [v, setV] = useState(undefined)
  useEffect(() => {
    let live = true
    loader().then((x) => live && setV(x))
    return () => { live = false }
  }, [loader])
  return v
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

const KEY = 'cs.picks'
function read() {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

// Pick slips live on this device only for now (no accounts yet).
export function usePicks() {
  const [picks, setPicks] = useState(read)
  const commit = (fn) =>
    setPicks((cur) => {
      const next = fn(cur)
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* storage blocked: keep in memory only */
      }
      return next
    })
  const add = useCallback((pick) => commit((cur) => [...cur.filter((x) => pickId(x) !== pickId(pick)), pick]), [])
  const remove = useCallback((pick) => commit((cur) => cur.filter((x) => pickId(x) !== pickId(pick))), [])
  return { picks, add, remove }
}
