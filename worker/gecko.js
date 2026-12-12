import { isAddress } from '../shared/address.js'

const network = '/onchain/networks/solana'
const api = 'https://pro-api.coingecko.com/api/v3'
export const ttl = { trending: 60, new: 60, detail: 60, candles: 300, prices: 60, markets: 60 }

export async function query(path, params, key) {
  const url = new URL(api + path)
  url.search = new URLSearchParams(params).toString()
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'x-cg-pro-api-key': key },
    redirect: 'manual', signal: AbortSignal.timeout(10000)
  })
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}

function number(value) {
  return value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value)
}

export function poolRows(payload, target) {
  const included = new Map((payload.included ?? []).map(item => [item.id, item.attributes]))
  const rows = []
  for (const pool of payload.data) {
    const attr = pool.attributes
    const refs = pool.relationships
    const base = refs?.base_token?.data?.id
    const quote = refs?.quote_token?.data?.id
    const side = target && quote === 'solana_' + target ? 'quote' : 'base'
    const id = side === 'base' ? base : quote
    const mint = id?.replace(/^solana_/, '')
    if (!isAddress(mint) || !isAddress(attr.address) || (target && mint !== target)) continue
    const token = included.get(id) ?? {}
    const symbol = token.symbol || mint.slice(0, 6)
    rows.push({
      mint, symbol, name: token.name || symbol, coinId: token.coingecko_coin_id || null,
      pool: attr.address, pair: attr.name || symbol, side,
      price: number(attr[side + '_token_price_usd']), liquidity: number(attr.reserve_in_usd),
      volume: number(attr.volume_usd?.h24), fdv: side === 'base' ? number(attr.fdv_usd) : null,
      change: side === 'base' ? number(attr.price_change_percentage?.h24) : null
    })
  }
  return rows
}

export function preferredPools(rows) {
  const best = new Map()
  for (const row of rows) {
    if (!best.has(row.mint) || (row.liquidity ?? -1) > (best.get(row.mint).liquidity ?? -1)) best.set(row.mint, row)
  }
  return [...best.values()]
}

export async function getData(route, args, key) {
  const request = (path, params) => query(path, params, key)
  const included = { include: 'base_token,quote_token' }
  if (route === 'trending' || route === 'new') {
    const payload = await request(network + '/' + route + '_pools', included)
    return preferredPools(poolRows(payload))
  }
  if (route === 'detail') {
    const payload = await request(network + '/tokens/' + args[0] + '/pools', included)
    return preferredPools(poolRows(payload, args[0]))[0] ?? null
  }
  if (route === 'candles') {
    const [pool, side, hours] = args
    const now = Math.floor(Date.now() / 1000)
    const payload = await request(network + '/pools/' + pool + '/ohlcv/hour', {
      currency: 'usd', token: side, aggregate: '1', limit: hours, before_timestamp: String(now)
    })
    const windowStart = Math.floor(now / 3600) * 3600 - (Number(hours) - 1) * 3600
    return payload.data.attributes.ohlcv_list
      .filter(row => Number.isFinite(row[0]) && row[0] >= windowStart && row[0] <= now && number(row[4]) !== null)
      .map(row => ({ time: row[0], close: Number(row[4]) })).sort((a, b) => a.time - b.time)
  }
  if (route === 'markets') {
    const rows = await request('/coins/markets', { vs_currency: 'usd', ids: args.join(','), sparkline: 'false' })
    return Object.fromEntries(rows.map(row => [row.id, number(row.current_price)]))
  }
  const payload = await request('/onchain/simple/networks/solana/token_price/' + args.join(','), {})
  return Object.fromEntries(Object.entries(payload.data.attributes.token_prices).map(([mint, val]) => [mint, number(val)]))
}
