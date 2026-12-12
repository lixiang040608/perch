import { useEffect, useRef, useState } from 'react'
import { getWallets } from '@wallet-standard/app'
import type { Wallet, WalletAccount } from '@wallet-standard/base'
import { isAddress } from '../shared/address.js'

type AccountList = readonly WalletAccount[]
type Features = {
  'standard:connect': { connect(): Promise<{ accounts: AccountList }> },
  'standard:disconnect'?: { disconnect(): Promise<void> },
  'standard:events': { on(event: 'change', listener: (change: { accounts?: AccountList }) => void): () => void }
}
const registry = getWallets()
function solanaAddress(accounts: AccountList) {
  return accounts.find(a => a.chains.some(chain => chain.startsWith('solana:')) && isAddress(a.address))?.address || ''
}
function compatible() {
  return registry.get().filter(w => w.chains.some(c => c.startsWith('solana:')) && 'standard:connect' in w.features && 'standard:events' in w.features)
}

export function WalletMenu({ address, setAddress }: { address: string, setAddress: (a: string) => void }) {
  const [wallets, setWallets] = useState(compatible)
  const [selected, select] = useState<Wallet>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const refresh = () => setWallets(compatible())
    const off = [registry.on('register', refresh), registry.on('unregister', refresh)]
    return () => off.forEach(f => f())
  }, [])
  useEffect(() => {
    if (!selected) return
    function sync(accounts: AccountList) {
      const next = solanaAddress(accounts)
      setAddress(next)
      if (!next) select(undefined)
    }
    if (!wallets.includes(selected)) { sync([]); return }
    const features = selected.features as unknown as Features
    const off = features['standard:events'].on('change', change => { if (change.accounts) sync(change.accounts) })
    sync(selected.accounts)
    return off
  }, [selected, wallets, setAddress])
  async function connect(wallet: Wallet) {
    setBusy(true)
    setError('')
    try {
      const features = wallet.features as unknown as Features
      const { accounts } = await features['standard:connect'].connect()
      const next = solanaAddress(accounts)
      if (!next) throw Error()
      select(wallet)
      setAddress(next)
      dialog.current?.close()
    } catch { setError('Connection did not complete. Try again in your wallet.') }
    finally { setBusy(false) }
  }
  async function disconnect() {
    setBusy(true)
    try {
      await (selected?.features as unknown as Features)?.['standard:disconnect']?.disconnect()
      select(undefined)
      setAddress('')
      dialog.current?.close()
    } catch { setError('Disconnect did not complete. Try again in your wallet.') }
    finally { setBusy(false) }
  }
  return <><button onClick={() => { setError(''); dialog.current?.showModal() }}>{address ? address.slice(0, 5) + '…' + address.slice(-4) : 'Connect wallet'}</button>
    <dialog ref={dialog} aria-labelledby="wallet-title"><h2 id="wallet-title">{address ? 'Connected wallet' : 'Connect a Solana wallet'}</h2>
      {address ? <><p className="address">{address}</p><button disabled={busy} onClick={disconnect}>Disconnect</button></> :
        <><p>{wallets.length ? 'Choose a wallet to open its watchlist in this browser.' : 'No compatible wallet detected. Enable a Solana wallet extension or continue with your guest watchlist.'}</p>
          {wallets.map((w, i) => <button key={i} disabled={busy} onClick={() => connect(w)}>{w.name}</button>)}</>}
      {error && <p role="alert">{error}</p>}<button onClick={() => dialog.current?.close()}>Close</button></dialog></>
}
