import { useState } from 'react'

const KEY = 'cs.installHint'
const safe = (fn, d) => { try { return fn() } catch { return d } }

// One-time nudge on phones that have not installed the app yet.
export default function InstallHint() {
  const [hidden, setHidden] = useState(() => safe(() => localStorage.getItem(KEY) === '1', false))
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
  const installed = safe(() => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, false)
  if (hidden || !mobile || installed) return null
  const dismiss = () => { safe(() => localStorage.setItem(KEY, '1')); setHidden(true) }
  return (
    <div className="hint">
      <a href="#/install">Add Lander to your home screen <span aria-hidden="true">→</span></a>
      <button onClick={dismiss} aria-label="Dismiss">×</button>
    </div>
  )
}
