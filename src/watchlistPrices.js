/** @typedef {import('./market').Result<Record<string, number | null>>} PriceResponse */

/**
 * @param {import('./market').Saved[]} saved
 * @param {AbortSignal} signal
 * @param {(path: string, signal: AbortSignal) => Promise<PriceResponse>} read
 */
export async function loadPrices(saved, signal, read) {
  let stale = false
  let updatedAt = Date.now()
  let firstError
  const failedMints = new Set()

  /** @type {Record<string, { price: number, source: 'pool' | 'market' }>} */
  const data = {}
  async function batches(route, ids, receive) {
    for (let i = 0; i < ids.length; i += 20) {
      signal.throwIfAborted()
      const batch = ids.slice(i, i + 20)
      let result
      try {
        result = await read(route + '/' + batch.join(','), signal)
      } catch (error) {
        signal.throwIfAborted()
        firstError ??= error
      }
      if (result) {
        stale ||= result.stale
        updatedAt = Math.min(updatedAt, result.updatedAt)
      }
      for (const id of batch) receive(id, result?.data[id], !result)
    }
  }

  await batches('prices', saved.map(row => row.mint), (mint, price, failed) => {
    if (Number.isFinite(price)) data[mint] = { price, source: 'pool' }
    if (failed) failedMints.add(mint)
  })

  const byCoin = new Map()
  for (const { mint, coinId } of saved) {
    if (data[mint] || typeof coinId !== 'string' || !/^[a-z0-9][a-z0-9-]{0,99}$/.test(coinId)) continue
    if (!byCoin.has(coinId)) byCoin.set(coinId, [])
    byCoin.get(coinId).push(mint)
  }
  await batches('markets', [...byCoin.keys()], (coinId, price, failed) => {
    for (const mint of byCoin.get(coinId)) {
      if (Number.isFinite(price)) {
        data[mint] = { price, source: 'market' }
        failedMints.delete(mint)
      }
      if (failed) failedMints.add(mint)
    }
  })

  if (failedMints.size === saved.length && firstError) throw firstError
  const warning = failedMints.size ? 'Some watchlist prices could not be loaded.' : undefined
  return { data, stale, updatedAt, warning }
}
