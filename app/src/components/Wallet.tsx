import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi'
import type { Connector } from 'wagmi'
import { APP_CHAIN } from '../lib/chain'
import { short } from '../lib/format'

function WalletIcon({ c }: { c: Connector }) {
  if (c.icon) return <img src={c.icon} alt="" />
  const fill = c.id === 'coinbaseWalletSDK' ? '#0B0B0C' : '#C8F169'
  return <svg className="wi" viewBox="0 0 32 32"><rect width="32" height="32" fill={fill} /><rect x="8" y="11" width="16" height="11" fill="#000" /></svg>
}

/** Wallet picker: lists every wallet the browser exposes plus Coinbase Wallet. Never auto-connects to one. */
export function WalletPicker({ onClose }: { onClose: () => void }) {
  const { connectors, connectAsync, isPending, error } = useConnect()
  const [busy, setBusy] = useState<string>()
  // The generic "Injected" entry duplicates named EIP-6963 wallets; show it only when nothing else was announced.
  const named = connectors.filter((c) => c.id !== 'injected')
  const list = named.some((c) => c.type === 'injected') ? named : connectors
  const seen = new Set<string>()
  const unique = list.filter((c) => (seen.has(c.name) ? false : (seen.add(c.name), true)))

  // Rendered into <body> so the sticky, blurred nav can't trap it at the top of the page.
  return createPortal(
    <div className="scrim" onClick={onClose} role="dialog" aria-modal="true" aria-label="Connect a wallet">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h4>Connect a wallet</h4>
          <button className="btn sm ghost" onClick={onClose}>Close</button>
        </div>
        {unique.map((c) => (
          <button key={c.uid} className="wallet-opt" disabled={isPending}
            onClick={async () => {
              setBusy(c.uid)
              try { await connectAsync({ connector: c, chainId: APP_CHAIN.id }); onClose() } catch { /* shown below */ } finally { setBusy(undefined) }
            }}>
            <WalletIcon c={c} />
            <span style={{ flex: 1 }}>{c.name === 'Injected' ? 'Browser wallet' : c.id === 'coinbaseWalletSDK' ? 'Base Account (Smart Wallet, passkey, no extension)' : c.name}</span>
            {busy === c.uid && <span className="small">Check your wallet</span>}
          </button>
        ))}
        <div style={{ padding: '16px 22px' }} className="small">
          {error ? <span className="down">{error.message.split('\n')[0]}</span> :
            <>No wallet yet? Coinbase Wallet works in any browser. Stack never asks for your recovery phrase or private key.</>}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function ConnectButton({ className = 'btn', label = 'Connect wallet' }: { className?: string; label?: string }) {
  const { address, chainId, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { switchChain, isPending } = useSwitchChain()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)

  if (isConnected && chainId !== APP_CHAIN.id)
    return <button className="btn red sm" disabled={isPending} onClick={() => switchChain({ chainId: APP_CHAIN.id })}>Switch to {APP_CHAIN.name}</button>
  if (isConnected)
    return (
      <div style={{ position: 'relative' }}>
        <button className="btn sm yellow" onClick={() => setMenu(!menu)}>{short(address)}</button>
        {menu && (
          <div className="modal" style={{ position: 'absolute', right: 0, top: 52, width: 220, zIndex: 60 }}>
            <Link className="wallet-opt" to="/app" onClick={() => setMenu(false)}>Dashboard</Link>
            <Link className="wallet-opt" to="/app/history" onClick={() => setMenu(false)}>Receipts</Link>
            <button className="wallet-opt" onClick={() => { disconnect(); setMenu(false) }}>Disconnect</button>
          </div>
        )}
      </div>
    )
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && <WalletPicker onClose={() => setOpen(false)} />}
    </>
  )
}
