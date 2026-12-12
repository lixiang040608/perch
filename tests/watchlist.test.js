import test from 'node:test'
import assert from 'node:assert/strict'
import { loadPrices } from '../src/watchlistPrices.js'

const signal = new AbortController().signal
const result = (data, stale = false, updatedAt = 100) => ({ data, stale, updatedAt })

test('keeps zero prices and older entries, groups only missing prices by coin ID', async () => {
  const rows = [
    { mint: 'a', coinId: 'one' }, { mint: 'b', coinId: 'two' },
    { mint: 'c', coinId: 'two' }, { mint: 'd' }, { mint: 'e', coinId: 'bad/id' }
  ]
  const calls = []
  const quotes = await loadPrices(rows, signal, async path => {
    calls.push(path)
    return path.startsWith('prices/') ? result({ a: 0, b: null, d: 4 }) : result({ two: 3 }, true, 90)
  })
  assert.deepEqual(calls, ['prices/a,b,c,d,e', 'markets/two'])
  assert.deepEqual(quotes.data, {
    a: { price: 0, source: 'pool' }, b: { price: 3, source: 'market' },
    c: { price: 3, source: 'market' }, d: { price: 4, source: 'pool' }
  })
  assert.equal(quotes.updatedAt, 90)
  assert.equal(quotes.stale, true)
})

test('batches both routes in groups of 20', async () => {
  const rows = Array.from({ length: 21 }, (_, i) => ({ mint: String(i), coinId: 'coin-' + i }))
  const calls = []
  const quotes = await loadPrices(rows, signal, async path => {
    const [route, batch] = path.split('/')
    calls.push([route, batch.split(',').length])
    return result({})
  })
  assert.deepEqual(calls, [['prices', 20], ['prices', 1], ['markets', 20], ['markets', 1]])
  assert.deepEqual(quotes.data, {})
  assert.equal(quotes.warning, undefined)
})

test('keeps available quotes when a fallback request fails', async () => {
  const quotes = await loadPrices([{ mint: 'a' }, { mint: 'b', coinId: 'two' }], signal, async path => {
    if (path.startsWith('markets/')) throw Error('offline')
    return result({ a: 5 })
  })
  assert.equal(quotes.data.a.price, 5)
  assert.ok(quotes.warning)
})

test('reports a total failure and stops on cancellation', async () => {
  await assert.rejects(loadPrices([{ mint: 'a' }], signal, async () => { throw Error('offline') }), /offline/)
  const controller = new AbortController()
  let requests = 0
  await assert.rejects(loadPrices([{ mint: 'b', coinId: 'two' }], controller.signal, async () => {
    requests++
    controller.abort()
    throw controller.signal.reason
  }), { name: 'AbortError' })
  assert.equal(requests, 1)
})
