import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { productName } from '../brand'
import { isAddress } from '../shared/address.js'
import type { Saved } from './market'
import { Detail, Discover, Watchlist } from './pages'
import { WalletMenu } from './WalletMenu'
import { updateList, useList } from './watchlist'
import './style.css'

function App() {
  const [path, setPath] = useState(() => location.hash.slice(1) || '/')
  const [address, setAddress] = useState('')
  const [saveError, setSaveError] = useState('')
  const [feed, setFeed] = useState('trending')
  const [sort, setSort] = useState('rank')
  const list = useList(address)
  const mint = path.startsWith('/token/') ? path.slice(7) : ''
  useEffect(() => {
    function navigate() {
      setPath(location.hash.slice(1) || '/')
      setSaveError('')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => setSaveError(''), [address])
  function toggle({ mint, symbol, name, coinId }: Saved) {
    try {
      updateList(address, rows => rows.some(row => row.mint === mint)
        ? rows.filter(row => row.mint !== mint)
        : [...rows, { mint, symbol, name, coinId }])
      setSaveError('')
    } catch { setSaveError('Could not save this change. Check your browser’s site storage and try again.') }
  }
  const actions = { saved: list.rows, toggle }
  return <>
    <a className="skip" href="#content" onClick={e => { e.preventDefault(); document.getElementById('content')?.focus() }}>Skip to content</a>
    <header><div className="bar"><a className="brand" href="#/"><i aria-hidden="true"/>{productName}</a>
      <nav aria-label="Main navigation"><a href="#/" aria-current={path === '/' ? 'page' : undefined}>Discover</a>
        <a href="#/watchlist" aria-current={path === '/watchlist' ? 'page' : undefined}>Watchlist <span>{list.rows.length}</span></a></nav>
      <WalletMenu address={address} setAddress={setAddress}/></div></header>
    <main id="content" tabIndex={-1}>
      {(saveError || list.error) && <p role="alert">{saveError || list.error}</p>}
      {path === '/' ? <Discover {...actions} feed={feed} setFeed={setFeed} sort={sort} setSort={setSort}/> : path === '/watchlist' ? <Watchlist {...actions} address={address}/> :
        isAddress(mint) ? <Detail key={mint} {...actions} mint={mint}/> :
        <><h1>Page not found</h1><a href="#/">Back to discovery</a></>}
    </main>
    <footer><small>Market data by <a href="https://www.coingecko.com" target="_blank" rel="noreferrer">CoinGecko</a> · Prices may lag · Not financial advice</small></footer>
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
