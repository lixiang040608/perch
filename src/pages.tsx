import { useState } from 'react'
import { isAddress } from '../shared/address.js'
import { productSlogan } from '../brand'
import { market, Status, usd, useQuery } from './market'
import type { Pool, Saved } from './market'
import { loadPrices } from './watchlistPrices'

type Actions = { saved: Saved[], toggle: (row: Saved) => void }
function Save({ row, saved, toggle }: Actions & { row: Saved }) {
  const active = saved.some(s => s.mint === row.mint)
  return <button aria-label={(active ? 'Remove ' : 'Save ') + row.symbol} aria-pressed={active} onClick={() => toggle(row)}>{active ? 'Saved' : 'Save'}</button>
}
function Token({ row }: { row: Saved }) {
  return <a className="token" href={'#/token/' + row.mint}><strong>{row.symbol}</strong><small>{row.name}</small></a>
}
function Change({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="chg flat">—</span>
  const cls = value > 0 ? 'chg up' : value < 0 ? 'chg down' : 'chg flat'
  return <span className={cls}>{(value > 0 ? '+' : '') + value.toFixed(2) + '%'}</span>
}
type DiscoveryControls = {
  feed: string, setFeed: (feed: string) => void, sort: string, setSort: (sort: string) => void
}
export function Discover({ feed, setFeed, sort, setSort, ...actions }: Actions & DiscoveryControls) {
  const [mint, setMint] = useState('')
  const [invalid, setInvalid] = useState(false)
  const query = useQuery(feed, signal => market<Pool[]>(feed, signal))
  const rows = [...(query.result?.data || [])]
  if (sort === 'volume' || sort === 'change') rows.sort((a,b) => (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity))
  return <><h1>Discover Solana tokens</h1><p className="lead">{productSlogan}</p>
    <form onSubmit={event => {
      event.preventDefault()
      if (isAddress(mint.trim())) location.hash = '/token/' + mint.trim()
      else setInvalid(true)
    }}><label htmlFor="mint">Open a token by mint address</label><div className="search"><input id="mint" placeholder="Solana mint address" value={mint} autoComplete="off" spellCheck={false}
      aria-invalid={invalid} onChange={e => { setMint(e.target.value); setInvalid(false) }}/><button>Open token</button></div>
      {invalid && <small role="alert">Enter a valid Solana mint address.</small>}</form>
    <div className="tools"><div className="switch">{['trending','new'].map(f => <button key={f} aria-pressed={f === feed} onClick={() => setFeed(f)}>{f === 'new' ? 'New pools' : 'Trending pools'}</button>)}</div>
      <label>Sort loaded pools <select value={sort} onChange={e => setSort(e.target.value)}><option value="rank">Feed order</option><option value="change">24h movers</option><option value="volume">24h volume</option></select></label></div>
    <Status query={query}/>{query.result && (rows.length ? <div className="scroll"><table><thead><tr>{['Token','Price (USD)','24h change','Pool liquidity','24h pool volume','Watchlist'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.mint}><td><Token row={row}/></td><td>{usd(row.price)}</td><td><Change value={row.change}/></td><td>{usd(row.liquidity,true)}</td><td>{usd(row.volume,true)}</td><td><Save {...actions} row={row}/></td></tr>)}</tbody></table></div> : <p>No pools returned for this feed.</p>)}</>
}

type Candle = { time: number, close: number }
function History({ row }: { row: Pool }) {
  const [hours, setHours] = useState('24')
  const path = ['candles',row.pool,row.side,hours].join('/')
  const query = useQuery(path, s => market<Candle[]>(path,s))
  const points = query.result?.data || []
  const prices = points.map(p => p.close)
  const high = Math.max(...prices), low = Math.min(...prices)
  const last = points.at(-1)
  const end = Math.floor((query.result?.updatedAt || Date.now()) / 3600000) * 3600
  const start = end - (Number(hours) - 1) * 3600
  const x = (c: Candle) => 4 + 792 * Math.max(0, Math.min(1,(c.time-start)/(end-start)))
  const y = (c: Candle) => high === low ? 65 : 124 - 118 * (c.close-low)/(high-low)
  return <section><div className="tools"><h2>Hourly close in USD</h2><div className="switch">{['24','168'].map(h => <button key={h} aria-pressed={h === hours} onClick={() => setHours(h)}>{h === '24' ? '24 hours' : '7 days'}</button>)}</div></div><Status query={query}/>
    {last ? <figure><div className="scale"><span>High {usd(high)}</span><span>Low {usd(low)}</span></div>
      <svg viewBox="0 0 800 130" role="img" aria-label={'Hourly closing prices, latest ' + usd(last.close)}>
        <defs><linearGradient id="perch-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14f195" stopOpacity="0.24"/><stop offset="100%" stopColor="#14f195" stopOpacity="0"/></linearGradient></defs>
        {[32, 65, 98].map(gy => <line key={gy} className="grid-line" x1="4" y1={gy} x2="796" y2={gy}/>)}
        {points.length > 1 && <polygon fill="url(#perch-area)" points={`${x(points[0])},128 ${points.map(c => `${x(c)},${y(c)}`).join(' ')} ${x(points[points.length - 1])},128`}/>}
        {points.map((c,i) => <g key={c.time}>{i > 0 && c.time - points[i-1].time <= 3600 && <line className="series" x1={x(points[i-1])} y1={y(points[i-1])} x2={x(c)} y2={y(c)}/>}<circle cx={x(c)} cy={y(c)} r="2.2"><title>{new Date(c.time*1000).toLocaleString()} · {usd(c.close)}</title></circle></g>)}
      </svg>
      <div className="scale"><small>{new Date(start*1000).toLocaleString()}</small><small>{new Date(end*1000).toLocaleString()}</small></div>
      <figcaption>{points.length} of {hours} hourly closes available.</figcaption></figure> : query.result && <p>No hourly prices available for this window.</p>}</section>
}
export function Detail({ mint, ...actions }: Actions & { mint: string }) {
  const query = useQuery(mint, s => market<Pool | null>('detail/' + mint,s))
  const row = query.result?.data
  return <><a className="back-link" href="#/">← Discover</a><h1>{row?.name || 'Token details'}</h1><p className="address">Mint · {mint}</p><Status query={query}/>
    {row ? <><div className="tools"><strong className="price">{usd(row.price)}</strong><Save row={row} {...actions}/></div>
      <dl><div><dt>24h change</dt><dd><Change value={row.change}/></dd></div>
        <div><dt>Pool liquidity</dt><dd>{usd(row.liquidity,true)}</dd></div><div><dt>24h pool volume</dt><dd>{usd(row.volume,true)}</dd></div>
        <div><dt>Fully diluted valuation</dt><dd>{usd(row.fdv,true)}</dd></div><div><dt>Price source</dt><dd>CoinGecko · USD</dd></div></dl>
      <h2>{row.pair}</h2><p className="address">Pool · {row.pool}</p><History row={row}/></> : query.result && <p>No indexed pool found for this mint.</p>}</>
}

function SavedPrices(actions: Actions) {
  const key = JSON.stringify(actions.saved.map(row => [row.mint, row.coinId]))
  const query = useQuery(key, signal => loadPrices(actions.saved, signal, market))
  return <><Status query={query}/><ul className="prices">{actions.saved.map(row => {
    const quote = query.result?.data[row.mint]
    return <li key={row.mint}><Token row={row}/><span className="quote">{quote ? usd(quote.price) : query.result ? 'Unavailable' : '—'}
      {quote?.source === 'market' && <small>CoinGecko market</small>}</span>
      <button aria-label={'Remove ' + row.symbol} onClick={() => actions.toggle(row)}>Remove</button></li>
  })}</ul></>
}
export function Watchlist(props: Actions & { address: string }) {
  return <><h1>Watchlist</h1><p className="lead">Saved in this browser{props.address ? ' for the connected address.' : ' as a guest.'}</p>
    {props.saved.length ? <SavedPrices {...props}/> : <p>Your list is empty. <a href="#/">Discover pools</a> and save a token to follow its price.</p>}</>
}
