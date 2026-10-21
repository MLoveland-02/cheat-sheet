// Small HTTP helpers shared by the data scripts.
// ESPN refuses requests that announce themselves as bots, so look like an ordinary client.
const AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'curl/8.5.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
]
export const SITE = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba'
export const WEB = 'https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba'
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function fetchJson(url, tries = 3) {
  let last
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': AGENTS[(i - 1) % AGENTS.length], Accept: '*/*' }, signal: AbortSignal.timeout(45000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch (e) {
      last = e
      if (i < tries) await sleep(1500 * i)
    }
  }
  throw new Error(`${url} failed: ${last.message}`)
}

// Run `worker` over `items` with a fixed number in flight.
export async function pool(items, worker, concurrency = 6) {
  const out = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await worker(items[i], i)
      }
    }),
  )
  return out
}
