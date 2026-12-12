import { useSyncExternalStore } from 'react'
import { isAddress } from '../shared/address.js'
import type { Saved } from './market'

function key(address: string) { return 'perch.watchlist.v1.' + (address || 'guest') }
function raw(address: string) { return localStorage.getItem(key(address)) || '[]' }
function parse(value: string): Saved[] {
  const rows: unknown = JSON.parse(value)
  if (!Array.isArray(rows)) throw Error('Invalid watchlist')
  return rows.filter(row => row && isAddress(row.mint) && typeof row.symbol === 'string' && typeof row.name === 'string')
}
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh)
  window.addEventListener('perch-watchlist', refresh)
  return () => {
    window.removeEventListener('storage', refresh)
    window.removeEventListener('perch-watchlist', refresh)
  }
}
export function useList(address: string) {
  const value = useSyncExternalStore(subscribe, () => {
    try { return raw(address) } catch { return '' }
  })
  try { return { rows: parse(value), error: '' } }
  catch { return { rows: [], error: 'Your saved list could not be read in this browser.' } }
}

export function updateList(address: string, update: (rows: Saved[]) => Saved[]) {
  const rows = update(parse(raw(address)))
  localStorage.setItem(key(address), JSON.stringify(rows))
  window.dispatchEvent(new Event('perch-watchlist'))
}
