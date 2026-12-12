import { useEffect, useState } from 'react'

export type Pool = {
  mint: string, pool: string, symbol: string, name: string, pair: string, side: 'base' | 'quote',
  price: number | null, liquidity: number | null, volume: number | null, change: number | null,
  fdv: number | null, coinId: string | null
}

export type Saved = Pick<Pool, 'mint' | 'symbol' | 'name'> & { coinId?: string | null }
export type Result<T> = { data: T, stale: boolean, updatedAt: number, warning?: string }

export async function market<T>(path: string, signal: AbortSignal): Promise<Result<T>> {
  const response = await fetch('/api/' + path, { signal })
  if (!response.ok) throw Error(response.status === 429 ? 'Market data is rate limited. Try again shortly.' : 'Market data is temporarily unavailable.')
  return response.json()
}

export function useQuery<T>(key: string, read: (signal: AbortSignal) => Promise<Result<T>>) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{ key: string, attempt: number, result?: Result<T>, error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    read(controller.signal).then(result => {
      if (!controller.signal.aborted) setState({ key, attempt, result })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ key, attempt, error: error.message })
    })
    return () => controller.abort()
  }, [key, attempt])
  const current = state?.key === key && state.attempt === attempt ? state : undefined
  return { ...current, retry: () => setAttempt(n => n + 1) }
}

export function Status({ query }: { query: { result?: Omit<Result<unknown>, 'data'>, error?: string, retry: () => void } }) {
  if (query.error) return <p role="alert">{query.error} <button onClick={query.retry}>Retry</button></p>
  if (!query.result) return <p role="status">Loading market data…</p>
  const { stale, updatedAt, warning } = query.result
  return stale || warning ? <p role="status">{stale && <>Showing cached data from {new Date(updatedAt).toLocaleString()}. </>}{warning} <button onClick={query.retry}>Refresh</button></p> : null
}

export function usd(value: number | null | undefined, compact = false) {
  if (value == null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: compact ? 'compact' : 'standard', maximumSignificantDigits: compact ? 3 : 5 }).format(value)
}
