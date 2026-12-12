import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ConnectButton } from './Wallet'
import { useMainnetNav } from '../lib/hooks'
import { STOCKS } from '../lib/stocks'

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Link to="/" className="logo" aria-label="Stack home">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect x="2" y="20" width="28" height="10" fill="currentColor" rx="2" />
        <rect x="7" y="11" width="18" height="7" fill="currentColor" rx="2" />
        <rect x="12" y="2" width="8" height="7" fill="#C8F169" rx="2" />
      </svg>
      stack
    </Link>
  )
}

export function Nav() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <header className="nav">
      <div className="wrap">
        <Logo />
        <nav className={`links ${open ? 'open' : ''}`}>
          <NavLink className="nl" to="/investors">Investors</NavLink>
          <NavLink className="nl" to="/curators">Curators</NavLink>
          <NavLink className="nl" to="/app/explore">Portfolios</NavLink>
          <NavLink className="nl" to="/security">Security</NavLink>
          <NavLink className="nl" to="/pricing">Pricing</NavLink>
          <NavLink className="nl" to="/docs">Docs</NavLink>
        </nav>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <Link className="btn sm ghost" to="/try" style={{ whiteSpace: 'nowrap' }}>Try it</Link>
          <ConnectButton className="btn sm" label="Sign in" />
          <button className="burger" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button>
        </div>
      </div>
    </header>
  )
}

export function Ticker() {
  const { data } = useMainnetNav()
  const items = STOCKS.map((s) => ({ t: s.symbol, p: data?.[s.ticker]?.price }))
  const row = [...items, ...items, ...items, ...items]
  return (
    <div className="ticker" aria-label="Live NAV prices from Chainlink on Base mainnet">
      <div className="ticker-track">
        {row.map((it, i) => (
          <div className="ticker-item" key={i}>
            <span>{it.t}</span>
            <span>{it.p ? `$${it.p.toFixed(2)}` : 'reading Base…'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="cols">
          <div className="stackv">
            <div style={{ filter: 'invert(0)' }}><span style={{ fontWeight: 600, fontSize: 40, letterSpacing: '-0.05em' }}>stack</span></div>
            <p className="small" style={{ opacity: .8 }}>Portfolios of tokenized US stocks on Base, run by curators who invest their own money alongside you.</p>
            <p className="small" style={{ opacity: .6 }}>Tokenized stocks on Base are offered only to persons outside the United States in eligible jurisdictions. Nothing on this site is investment advice. The testnet app uses stand-in tokens with no value.</p>
          </div>
          <div><h4>Product</h4><Link to="/investors">For investors</Link><Link to="/curators">For curators</Link><Link to="/app/explore">Portfolios</Link><Link to="/app/leaderboard">Leaderboard</Link><Link to="/pricing">Pricing</Link></div>
          <div><h4>Trust</h4><Link to="/security">Security</Link><Link to="/docs">Developer docs</Link><Link to="/docs#addresses">Contract addresses</Link><a href="https://github.com/GodlyDeveloper1/stack">Source code</a></div>
          <div><h4>Company</h4><Link to="/about">About</Link><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/faq">FAQ</Link><a href="mailto:godlydeveloper1@gmail.com">Contact</a><a href="/agents.md">For AI agents</a></div>
        </div>
        <div className="row between small" style={{ marginTop: 56, opacity: .6 }}>
          <span>© 2026 Stack, built by Diaguren Labs (RC 9187158), Lagos</span>
          <span>Not affiliated with or endorsed by Base, Coinbase or any listed company.</span>
        </div>
      </div>
    </footer>
  )
}
