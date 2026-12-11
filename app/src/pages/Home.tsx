import { Link } from 'react-router-dom'
import { useReadContract } from 'wagmi'
import { HeroStack, DepositSplit, Reveal } from '../components/Motion'
import { Ticker } from '../components/Chrome'
import { CountUp, MixBar } from '../components/UI'
import { FAQ, FEES } from '../lib/content'
import { factoryAbi } from '../lib/abi'
import { APP_CHAIN } from '../lib/chain'
import { activeDeployment } from '../lib/deployments'
import { useVaultList, useVaults, performance, skin, useStockMap } from '../lib/hooks'
import { pct, usd } from '../lib/format'

export function Traction() {
  const d = activeDeployment()
  const { data } = useReadContract({ address: d?.factory, abi: factoryAbi, functionName: 'stats', chainId: APP_CHAIN.id, query: { enabled: !!d, refetchInterval: 20_000 } })
  const s = (data as bigint[] | undefined) ?? []
  const n = (i: number) => Number(s[i] ?? 0n)
  return (
    <div className="kpis" style={{ background: 'var(--paper)', color: 'var(--ink)' }}>
      <div><div className="k">Portfolios published</div><div className="v"><CountUp value={n(0)} format={(v) => Math.round(v).toString()} /></div></div>
      <div><div className="k">People who invested</div><div className="v"><CountUp value={n(1)} format={(v) => Math.round(v).toString()} /></div></div>
      <div><div className="k">Total deposited</div><div className="v"><CountUp value={n(2) / 1e6} format={(v) => usd(v, 0)} /></div></div>
      <div><div className="k">On-chain actions</div><div className="v"><CountUp value={n(5)} format={(v) => Math.round(v).toString()} /></div></div>
    </div>
  )
}

export function TopPortfolios({ limit = 3 }: { limit?: number }) {
  const { data } = useVaultList()
  const { vaults } = useVaults(data as `0x${string}`[] | undefined)
  const map = useStockMap()
  const top = [...vaults].sort((a, b) => performance(b) - performance(a)).slice(0, limit)
  if (!top.length) return <p className="muted">Portfolios appear here as soon as the first curator publishes one.</p>
  return (
    <div className="grid g3" style={{ gap: 20 }}>
      {top.map((v) => (
        <Link key={v.address} to={`/app/p/${v.address}`} className="card stackv">
          <div className="row between"><h3>{v.name}</h3>{v.exited && <span className="pill red">Curator exited</span>}</div>
          <MixBar parts={v.stocks.map((a, i) => ({ label: map[a.toLowerCase()]?.ticker ?? '?', w: v.weights[i] / 100, color: map[a.toLowerCase()]?.color ?? '#000' }))} />
          <div className="row between">
            <span className={`big-num ${performance(v) >= 0 ? 'up' : 'down'}`} style={{ fontSize: 48 }}>{pct(performance(v), 1)}</span>
            <span className="small" style={{ textAlign: 'right' }}>Curator owns {(skin(v) * 100).toFixed(0)}%<br />Fee {v.fee}% of profit</span>
          </div>
        </Link>
      ))}
    </div>
  )
}

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="stackv" style={{ gap: 30 }}>
            <h1>Invest in a whole portfolio of US stocks in one tap.</h1>
            <p className="lead">Curators publish portfolios of tokenized stocks on Base and put their own money in first. You copy them with one deposit. They only get paid when you make money.</p>
            <div className="row">
              <Link to="/try" className="btn yellow">Try it in 3 minutes</Link>
              <Link to="/app/explore" className="btn ghost">Browse portfolios</Link>
            </div>
          </div>
          <div className="row small" style={{ gap: 28 }}>
            <span><b>Built on Base</b><br />Coinbase tokenized stocks</span>
            <span><b>Non-custodial</b><br />Withdraw any time</span>
            <span><b>0% if you lose</b><br />Fees from profit only</span>
          </div>
        </div>
        <div className="hero-stage"><HeroStack /></div>
      </section>

      <Ticker />

      <section className="slab on-red">
        <div className="wrap grid g2" style={{ gap: 56 }}>
          <Reveal><h2>Most of the world still buys US stocks one ticker at a time.</h2></Reveal>
          <div className="stackv" style={{ gap: 26 }}>
            <p className="lead">If you live outside the US, a diversified basket of American companies usually means a foreign brokerage account, high minimums, slow transfers and fees on every trade.</p>
            <p className="lead">Tokenized stocks on Base fixed access: Apple or NVIDIA now sit in a normal wallet and trade around the clock. But you still buy them one by one, and copying someone who knows what they are doing means trusting a screenshot.</p>
            <p className="lead" style={{ fontWeight: 800 }}>Stack turns a good portfolio into something you can buy in one go, with a track record nobody can fake.</p>
          </div>
        </div>
      </section>

      <DepositSplit />

      <section className="slab on-blue">
        <div className="wrap stackv" style={{ gap: 56 }}>
          <Reveal><h2 style={{ maxWidth: '14ch' }}>Two rules, written into the contract.</h2></Reveal>
          <div className="grid g2" style={{ gap: 0, border: '1px solid #232326', borderRadius: 20 }}>
            <div style={{ padding: 36, borderRight: '1px solid #232326' }} className="stackv">
              <span className="big-num">{FEES.lockDays} days</span>
              <h3>Curators invest first, and you can see if they leave.</h3>
              <p>To publish a portfolio, a curator puts in at least ${FEES.minSeed} of their own money, locked for {FEES.lockDays} days. If they later pull out more than half, the portfolio closes to new money and shows “curator exited” to everyone.</p>
            </div>
            <div style={{ padding: 36 }} className="stackv">
              <span className="big-num">$0</span>
              <h3>No profit, no fee.</h3>
              <p>No yearly management fee, no deposit fee. When you withdraw above your high-water mark, the curator takes a share of the gain only, up to {FEES.perfMax}%. In a losing year you pay nothing to anyone.</p>
            </div>
          </div>
          <div className="notice" style={{ background: 'var(--yellow)', color: 'var(--ink)' }}>
            Example: you put in $1,000 and withdraw at $1,200. With a 20% fee, the curator earns 20% of the $200 gain, which is $40. You keep $1,160. Had you withdrawn at $900, the fee would be $0.
          </div>
        </div>
      </section>

      <section className="slab">
        <div className="wrap stackv" style={{ gap: 40 }}>
          <h2>Built for two kinds of people.</h2>
          <div className="grid g2" style={{ gap: 20 }}>
            <Link to="/investors" className="card stackv" style={{ padding: 40, background: 'var(--yellow)', minHeight: 340, justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 44 }}>I want to invest</h3>
              <p>Copy a portfolio from someone with a public record and their own money on the line. Start with $10, leave whenever you like.</p>
              <span className="link">How investing works</span>
            </Link>
            <Link to="/curators" className="card stackv" style={{ padding: 40, background: 'var(--ink)', color: '#fff', minHeight: 340, justifyContent: 'space-between' }}>
              <h3 style={{ fontSize: 44 }}>I pick stocks well</h3>
              <p>Publish your portfolio, invest in it yourself, and earn a share of the profit you make for everyone who follows you.</p>
              <span className="link">How curating works</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="slab on-yellow">
        <div className="wrap stackv" style={{ gap: 36 }}>
          <div className="row between"><h2>Live on Base Sepolia.</h2><Link to="/app/leaderboard" className="btn">See the leaderboard</Link></div>
          <p className="lead">These numbers are read from the Stack contracts right now, not typed into the page.</p>
          <Traction />
          <TopPortfolios />
        </div>
      </section>

      <section className="slab on-ink">
        <div className="wrap grid g2" style={{ gap: 56 }}>
          <h2>Your money stays yours.</h2>
          <div className="stackv">
            <p className="lead">Stack never holds your funds. Each portfolio is its own contract on Base that only lets you withdraw your own slice.</p>
            <ul className="lead" style={{ margin: 0, paddingLeft: 22 }}>
              <li>No admin key can move investor money or pause withdrawals.</li>
              <li>Mix changes are announced on-chain and wait out a notice period.</li>
              <li>Every rule on this page is enforced by code you can read.</li>
            </ul>
            <div><Link to="/security" className="btn yellow">Read the security model</Link></div>
          </div>
        </div>
      </section>

      <section className="slab">
        <div className="wrap grid g2" style={{ gap: 56 }}>
          <div className="stackv"><h2>Questions</h2><Link className="link" to="/faq">All questions</Link></div>
          <div>{FAQ.slice(0, 5).map((f) => <details key={f.q}><summary>{f.q}</summary><div><p>{f.a}</p></div></details>)}</div>
        </div>
      </section>

      <section className="slab on-red" style={{ textAlign: 'left' }}>
        <div className="wrap stackv" style={{ gap: 32 }}>
          <h1 style={{ maxWidth: '12ch' }}>Start with test money. Keep the habit.</h1>
          <div className="row"><Link to="/try" className="btn yellow">Try it in 3 minutes</Link><Link to="/curators" className="btn ghost">Publish a portfolio</Link></div>
        </div>
      </section>
    </>
  )
}
