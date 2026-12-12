import { getData, ttl } from './gecko.js'
import { isAddress } from '../shared/address.js'

function parseRoute(url) {
  const [route, ...args] = url.pathname.slice(5).split('/')
  if (url.search) return null
  if (['trending', 'new'].includes(route) && !args.length) return { route, args }
  if (route === 'detail' && args.length === 1 && isAddress(args[0])) return { route, args }
  if (route === 'candles' && args.length === 3 && isAddress(args[0]) &&
    ['base', 'quote'].includes(args[1]) && ['24', '168'].includes(args[2])) return { route, args }
  if (['prices', 'markets'].includes(route) && args.length === 1) {
    const ids = [...new Set(args[0].split(','))].sort()
    const valid = route === 'prices' ? isAddress : id => /^[a-z0-9][a-z0-9-]{0,99}$/.test(id)
    if (ids.length <= 20 && ids.every(valid)) return { route, args: ids }
  }
  return null
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    const fail = (message, status) => Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } })
    if (request.method !== 'GET') return fail('Use GET for market data.', 405)
    const parsed = parseRoute(url)
    if (!parsed) return fail('Unknown market route or invalid parameters.', 400)
    if (!env.COINGECKO_PRO_API_KEY) return fail('Market data is offline. Configure the Worker secret to connect CoinGecko.', 503)
    const { route, args } = parsed
    const cache = caches.default
    const cacheKey = new Request(url.origin + '/__market_cache/v1/' + route + '/' + args.join(','))
    const hit = await cache.match(cacheKey)
    const previous = hit ? await hit.json() : null
    if (previous && Date.now() - previous.updatedAt < ttl[route] * 1000) return Response.json(previous)
    try {
      const data = await getData(route, args, env.COINGECKO_PRO_API_KEY)
      const body = { data, updatedAt: Date.now(), stale: false }
      ctx.waitUntil(cache.put(cacheKey, Response.json(body, { headers: { 'Cache-Control': 'public, max-age=3600' } })))
      return Response.json(body)
    } catch (error) {
      if (previous) return Response.json({ ...previous, stale: true })
      if (error.message === '429') return fail('CoinGecko rate limit reached. Try again shortly.', 429)
      if (/^[3-5]\d{2}$/.test(error.message)) {
        return fail(`CoinGecko returned HTTP ${error.message}. Check the upstream plan or retry.`, 502)
      }
      return fail('Market data is unavailable. Check the upstream plan or retry.', 502)
    }
  }
}
