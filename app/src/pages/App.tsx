import { CuratorName } from '../components/Basename'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { useAccount, useReadContract, useReadContracts } from 'wagmi'
import { parseUnits } from 'viem'
import { ConnectButton } from '../components/Wallet'
import { MixBar, NavChart, TxStatus, useTx } from '../components/UI'
import { APP_CHAIN, EXPLORER } from '../lib/chain'
import { activeDeployment } from '../lib/deployments'
import { factoryAbi, usdcAbi, vaultAbi, marketAbi } from '../lib/abi'
import { performance, skin, useStockMap, useVaultList, useVaults, type VaultSummary } from '../lib/hooks'
import { ago, date, fromUsdc, pct, short, usd } from '../lib/format'
import { Traction } from './Home'

const KIND = ['Deposit', 'Withdrawal', 'Rebalance announced', 'Rebalance run']

export function AppShell({ children }: { children: ReactNode }) {
  const d = activeDeployment()
  return (
    <div className="app-shell">
      <aside className="side">
        <NavLink end to="/app">Dashboard</NavLink>
        <NavLink to="/app/explore">Portfolios</NavLink>
        <NavLink to="/app/leaderboard">Leaderboard</NavLink>
        <NavLink to="/app/create">Publish</NavLink>
        <NavLink to="/app/history">Receipts</NavLink>
        <NavLink to="/try">3-minute tour</NavLink>
      </aside>
      <div className="main">
        {!d && <div className="notice red" style={{ marginBottom: 24 }}>The Stack contracts are not deployed from this build yet. The operator can deploy them from <Link className="link" to="/deploy">/deploy</Link>.</div>}
        {children}
      </div>
    </div>
  )
}

function useUsdc() {
  const d = activeDeployment()
  const { address } = useAccount()
  return useReadContract({ address: d?.usdc, abi: usdcAbi, functionName: 'balanceOf', args: [address!], chainId: APP_CHAIN.id, query: { enabled: !!address && !!d, refetchInterval: 8_000 } })
}

export function FaucetButton({ onDone }: { onDone?: () => void }) {
  const d = activeDeployment()
  const tx = useTx()
  const bal = useUsdc()
  return (
    <div className="stackv" style={{ gap: 10 }}>
      <div className="row">
        <button className="btn yellow" disabled={tx.busy || !d} onClick={async () => { await tx.send({ address: d!.usdc, abi: usdcAbi, functionName: 'faucet' }, { done: '1,000 test USDC is in your wallet.' }); bal.refetch(); onDone?.() }}>Claim 1,000 test USDC</button>
        <span className="num">Balance: <b>{usd(fromUsdc(bal.data as bigint))}</b></span>
      </div>
      <TxStatus s={tx.status} />
    </div>
  )
}

function useAllVaults() {
  const { data } = useVaultList()
  return useVaults(data as `0x${string}`[] | undefined)
}

function mix(v: VaultSummary, map: ReturnType<typeof useStockMap>) {
  return v.stocks.map((a, i) => ({ label: map[a.toLowerCase()]?.ticker ?? short(a), w: v.weights[i] / 100, color: map[a.toLowerCase()]?.color ?? '#000' }))
}

function VaultRow({ v, map }: { v: VaultSummary; map: ReturnType<typeof useStockMap> }) {
  return (
    <Link to={`/app/p/${v.address}`} className="card" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1.4fr) repeat(3, minmax(0,1fr))', gap: 20, alignItems: 'center', marginTop: -2 }}>
      <div className="stackv" style={{ gap: 4 }}><h4>{v.name}</h4><span className="small muted"><CuratorName handle={v.handle} curator={v.curator} fallback={short(v.curator)} /> · {v.investors} investors</span></div>
      <MixBar parts={mix(v, map)} />
      <div className={`num ${performance(v) >= 0 ? 'up' : 'down'}`} style={{ fontSize: 26, fontWeight: 300 }}>{pct(performance(v), 1)}</div>
      <div className="small"><b>{(skin(v) * 100).toFixed(0)}%</b><br />curator's own</div>
      <div className="small">{v.exited ? <span className="pill red">Curator exited</span> : <><b>{v.fee}%</b><br />of profit</>}</div>
    </Link>
  )
}

export function Explore() {
  const { vaults, isLoading } = useAllVaults()
  const map = useStockMap()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'perf' | 'skin' | 'size' | 'new'>('perf')
  const list = vaults.filter((v) => (v.name + v.thesis + v.handle).toLowerCase().includes(q.toLowerCase())).sort((a, b) =>
    sort === 'perf' ? performance(b) - performance(a) : sort === 'skin' ? skin(b) - skin(a) : sort === 'size' ? b.total - a.total : b.createdAt - a.createdAt)
  return (
    <AppShell>
      <div className="stackv" style={{ gap: 24 }}>
        <div className="row between"><h2>Portfolios</h2><Link className="btn" to="/app/create">Publish yours</Link></div>
        <div className="row">
          <input className="input" style={{ maxWidth: 340 }} placeholder="Search by name or curator" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search portfolios" />
          {(['perf', 'skin', 'size', 'new'] as const).map((s) => (
            <button key={s} className={`btn sm ${sort === s ? 'blue' : 'ghost'}`} onClick={() => setSort(s)}>
              {{ perf: 'Best return', skin: 'Most curator money', size: 'Largest', new: 'Newest' }[s]}
            </button>
          ))}
        </div>
        <div>
          {isLoading && <p className="muted">Reading portfolios from Base…</p>}
          {!isLoading && !list.length && <p className="muted">No portfolios match. Publish the first one.</p>}
          {list.map((v) => <VaultRow key={v.address} v={v} map={map} />)}
        </div>
      </div>
    </AppShell>
  )
}

export function Leaderboard() {
  const { vaults } = useAllVaults()
  const curators = useMemo(() => {
    const m = new Map<string, { curator: string; handle: string; best: number; aum: number; investors: number; earned: number; count: number }>()
    vaults.forEach((v) => {
      const c = m.get(v.curator) ?? { curator: v.curator, handle: v.handle, best: -Infinity, aum: 0, investors: 0, earned: 0, count: 0 }
      c.best = Math.max(c.best, performance(v)); c.aum += v.total; c.investors += v.investors; c.earned += v.earned; c.count++
      m.set(v.curator, c)
    })
    return [...m.values()].sort((a, b) => b.best - a.best)
  }, [vaults])
  return (
    <AppShell>
      <div className="stackv" style={{ gap: 24 }}>
        <h2>Curator leaderboard</h2>
        <p className="muted">Ranked by the best on-chain return of any portfolio they run. Fees earned are paid from investors' profit only.</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead><tr><th>#</th><th>Curator</th><th className="r">Best return</th><th className="r">Money managed</th><th className="r">Investors</th><th className="r">Fees earned</th></tr></thead>
            <tbody>
              {curators.map((c, i) => (
                <tr key={c.curator} style={i === 0 ? { background: 'var(--yellow)' } : undefined}>
                  <td className="num" style={{ fontWeight: 500, fontSize: 22 }}>{i + 1}</td>
                  <td><b><CuratorName handle={c.handle} curator={c.curator} fallback={short(c.curator)} /></b><br /><a className="small link" href={`${EXPLORER}/address/${c.curator}`} target="_blank" rel="noreferrer">{short(c.curator)}</a></td>
                  <td className={`r num ${c.best >= 0 ? 'up' : 'down'}`} style={{ fontSize: 22 }}>{pct(c.best, 1)}</td>
                  <td className="r num">{usd(c.aum)}</td><td className="r num">{c.investors}</td><td className="r num">{usd(c.earned)}</td>
                </tr>
              ))}
              {!curators.length && <tr><td colSpan={6} className="muted">No curators yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  )
}

export function Dashboard() {
  const { address, isConnected } = useAccount()
  const { vaults } = useAllVaults()
  const map = useStockMap()
  const d = activeDeployment()
  const pos = useReadContracts({
    contracts: vaults.flatMap((v) => [
      { address: v.address, abi: vaultAbi, functionName: 'valueOf', args: [address], chainId: APP_CHAIN.id },
      { address: v.address, abi: vaultAbi, functionName: 'sharesOf', args: [address], chainId: APP_CHAIN.id },
      { address: v.address, abi: vaultAbi, functionName: 'highWaterMark', args: [address], chainId: APP_CHAIN.id },
    ]) as any,
    query: { enabled: !!address && vaults.length > 0, refetchInterval: 10_000 },
  })
  const rec = useReadContract({ address: d?.factory, abi: factoryAbi, functionName: 'receipts', args: [address!], chainId: APP_CHAIN.id, query: { enabled: !!address && !!d } })
  const bal = useUsdc()
  const mine = vaults.map((v, i) => ({ v, value: fromUsdc(pos.data?.[i * 3]?.result as bigint), shares: (pos.data?.[i * 3 + 1]?.result as bigint) ?? 0n, hwm: Number((pos.data?.[i * 3 + 2]?.result as bigint) ?? 0n) / 1e6 })).filter((x) => x.shares > 0n)
  const invested = mine.reduce((s, x) => s + (x.hwm * Number(x.shares)) / 1e18, 0)
  const value = mine.reduce((s, x) => s + x.value, 0)
  const curating = vaults.filter((v) => v.curator.toLowerCase() === address?.toLowerCase())

  if (!isConnected) return (
    <AppShell><div className="stackv" style={{ gap: 24, maxWidth: 640 }}><h2>Sign in with your wallet</h2><p className="lead">Your dashboard shows every portfolio you hold, what it is worth and every receipt. Nothing is stored off-chain.</p><ConnectButton /></div></AppShell>
  )
  return (
    <AppShell>
      <div className="stackv" style={{ gap: 32 }}>
        <div className="row between"><h2>Your money</h2><span className="small">{short(address)}</span></div>
        <div className="kpis">
          <div><div className="k">Worth now</div><div className="v">{usd(value)}</div></div>
          <div><div className="k">Cost basis</div><div className="v">{usd(invested)}</div></div>
          <div><div className="k">Gain</div><div className={`v ${value - invested >= 0 ? 'up' : 'down'}`}>{usd(value - invested)}</div></div>
          <div><div className="k">Cash (test USDC)</div><div className="v">{usd(fromUsdc(bal.data as bigint))}</div></div>
        </div>
        {fromUsdc(bal.data as bigint) < 1 && <FaucetButton />}
        <div className="stackv" style={{ gap: 0 }}>
          <h3 style={{ marginBottom: 16 }}>Your portfolios</h3>
          {!mine.length && <div className="card stackv"><p>You don't hold any portfolio yet.</p><div><Link className="btn yellow" to="/app/explore">Find a portfolio</Link></div></div>}
          {mine.map(({ v, value }) => (
            <Link key={v.address} to={`/app/p/${v.address}`} className="card row between" style={{ marginTop: -2 }}>
              <div className="stackv" style={{ gap: 6, minWidth: 220 }}><h4>{v.name}</h4><div style={{ width: 220 }}><MixBar parts={mix(v, map)} /></div></div>
              <span className="num" style={{ fontSize: 32, fontWeight: 200 }}>{usd(value)}</span>
              <span className={`num ${performance(v) >= 0 ? 'up' : 'down'}`}>{pct(performance(v), 1)} since launch</span>
              {v.exited && <span className="pill red">Curator exited</span>}
            </Link>
          ))}
        </div>
        {curating.length > 0 && (
          <div className="stackv" style={{ gap: 0 }}>
            <h3 style={{ marginBottom: 16 }}>Portfolios you curate</h3>
            {curating.map((v) => <VaultRow key={v.address} v={v} map={map} />)}
          </div>
        )}
        <div className="stackv" style={{ gap: 12 }}>
          <div className="row between"><h3>Latest receipts</h3><Link className="link" to="/app/history">All receipts</Link></div>
          <Receipts rows={((rec.data as any[]) ?? []).slice(-5).reverse()} vaults={vaults} />
        </div>
      </div>
    </AppShell>
  )
}

function Receipts({ rows, vaults }: { rows: any[]; vaults: VaultSummary[] }) {
  if (!rows.length) return <p className="muted">No receipts yet. Every deposit and withdrawal will show up here.</p>
  const name = (a: string) => vaults.find((v) => v.address.toLowerCase() === a.toLowerCase())?.name ?? short(a)
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead><tr><th>When</th><th>What</th><th>Portfolio</th><th className="r">USDC</th><th className="r">Price per share</th><th className="r">Fee</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i}>
            <td>{date(Number(r.time))}</td><td><b>{KIND[r.kind]}</b></td>
            <td><Link className="link" to={`/app/p/${r.vault}`}>{name(r.vault)}</Link></td>
            <td className="r num">{r.usdc ? usd(fromUsdc(r.usdc)) : '—'}</td>
            <td className="r num">${(Number(r.navPerShare) / 1e6).toFixed(4)}</td>
            <td className="r num">{r.fee ? usd(fromUsdc(r.fee)) : '$0.00'}</td>
          </tr>))}
        </tbody>
      </table>
    </div>
  )
}

export function History() {
  const { address, isConnected } = useAccount()
  const d = activeDeployment()
  const { vaults } = useAllVaults()
  const rec = useReadContract({ address: d?.factory, abi: factoryAbi, functionName: 'receipts', args: [address!], chainId: APP_CHAIN.id, query: { enabled: !!address && !!d } })
  return (
    <AppShell>
      <div className="stackv" style={{ gap: 24 }}>
        <h2>Receipts</h2>
        <p className="muted">Written by the Stack contracts on every action. Anyone can verify them by calling <code>receipts(address)</code> on the factory.</p>
        {isConnected ? <Receipts rows={((rec.data as any[]) ?? []).slice().reverse()} vaults={vaults} /> : <ConnectButton />}
      </div>
    </AppShell>
  )
}

export function Portfolio() {
  const { address: vaultAddr } = useParams()
  const addr = vaultAddr as `0x${string}`
  const { vaults, refetch } = useVaults(addr ? [addr] : [])
  const v = vaults[0]
  const map = useStockMap()
  const { address } = useAccount()
  const d = activeDeployment()
  const extra = useReadContracts({
    contracts: [
      { address: addr, abi: vaultAbi, functionName: 'holdings', chainId: APP_CHAIN.id },
      { address: addr, abi: vaultAbi, functionName: 'pendingRebalance', chainId: APP_CHAIN.id },
      { address: addr, abi: vaultAbi, functionName: 'sharesOf', args: [address ?? '0x0000000000000000000000000000000000000000'], chainId: APP_CHAIN.id },
      { address: addr, abi: vaultAbi, functionName: 'valueOf', args: [address ?? '0x0000000000000000000000000000000000000000'], chainId: APP_CHAIN.id },
      { address: addr, abi: vaultAbi, functionName: 'highWaterMark', args: [address ?? '0x0000000000000000000000000000000000000000'], chainId: APP_CHAIN.id },
      { address: d?.usdc, abi: usdcAbi, functionName: 'allowance', args: [address ?? '0x0000000000000000000000000000000000000000', addr], chainId: APP_CHAIN.id },
    ] as any,
    query: { enabled: !!addr, refetchInterval: 8_000 },
  })
  const bal = useUsdc()
  const refresh = () => { refetch(); extra.refetch(); bal.refetch() }
  if (!v) return <AppShell><p className="muted">Reading portfolio from Base…</p></AppShell>

  const [hs, hb, hu] = (extra.data?.[0]?.result as [string[], bigint[], bigint[]]) ?? [[], [], []]
  const [ps, pw, eta] = (extra.data?.[1]?.result as [string[], number[], bigint]) ?? [[], [], 0n]
  const myShares = (extra.data?.[2]?.result as bigint) ?? 0n
  const myValue = fromUsdc(extra.data?.[3]?.result as bigint)
  const hwm = Number((extra.data?.[4]?.result as bigint) ?? 0n) / 1e6
  const allowance = (extra.data?.[5]?.result as bigint) ?? 0n
  const isCurator = address?.toLowerCase() === v.curator.toLowerCase()
  const now = Date.now() / 1000

  return (
    <AppShell>
      <div className="stackv" style={{ gap: 32 }}>
        {v.exited && <div className="notice red"><b>The curator has pulled out more than half of their own money.</b> This portfolio no longer accepts deposits. You can still withdraw at any time.</div>}
        {Number(eta) > 0 && (
          <div className="notice">
            <b>Rebalance announced.</b> New mix: {ps.map((s, i) => `${map[s.toLowerCase()]?.ticker ?? short(s)} ${Number(pw[i]) / 100}%`).join(', ')}. {Number(eta) > now ? <>It can run {ago(Number(eta)).replace(' ago', '')} from now ({date(Number(eta))}). If you don't like it, you can withdraw before then.</> : <>The notice period is over; anyone can run it.</>}
            {Number(eta) <= now && <ExecuteRebalance vault={addr} onDone={refresh} />}
          </div>
        )}
        <div className="grid g2" style={{ gap: 40, alignItems: 'start' }}>
          <div className="stackv" style={{ gap: 20 }}>
            <span className="small">Curated by <a className="link" href={`${EXPLORER}/address/${v.curator}`} target="_blank" rel="noreferrer"><CuratorName handle={v.handle} curator={v.curator} fallback={short(v.curator)} /></a> · launched {date(v.createdAt)}</span>
            <h1 style={{ fontSize: 'clamp(40px,5vw,72px)' }}>{v.name}</h1>
            {v.thesis && <p className="lead">{v.thesis}</p>}
            <MixBar parts={mix(v, map)} />
          </div>
          <div className="kpis" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div><div className="k">Since launch</div><div className={`v ${performance(v) >= 0 ? 'up' : 'down'}`}>{pct(performance(v), 2)}</div></div>
            <div><div className="k">Value per share</div><div className="v">${v.nav.toFixed(4)}</div></div>
            <div style={{ borderTop: 'var(--thin)' }}><div className="k">Curator's own money</div><div className="v">{(skin(v) * 100).toFixed(1)}%</div></div>
            <div style={{ borderTop: 'var(--thin)' }}><div className="k">Fee, from profit only</div><div className="v">{v.fee}%</div></div>
          </div>
        </div>

        <div className="card" style={{ padding: 0 }}>
          <div className="row between" style={{ padding: '18px 22px', borderBottom: 'var(--thin)' }}><h4>On-chain track record</h4><span className="small muted">{v.history.length} checkpoints · {usd(v.total)} in the portfolio · {v.investors} investors</span></div>
          <div style={{ padding: 22 }}><NavChart points={v.history} /></div>
        </div>

        <div className="grid g2" style={{ gap: 24, alignItems: 'start' }}>
          <div className="stackv" style={{ gap: 24 }}>
            {v.exited ? null : <InvestBox vault={addr} usdc={d!.usdc} allowance={allowance} balance={fromUsdc(bal.data as bigint)} onDone={refresh} />}
            {myShares > 0n && <WithdrawBox vault={addr} shares={myShares} value={myValue} hwm={hwm} fee={v.fee} isCurator={isCurator} lockedUntil={v.lockedUntil} onDone={refresh} />}
            {isCurator && !v.exited && <CuratorTools vault={addr} onDone={refresh} />}
          </div>
          <div className="card stackv">
            <h4>What the portfolio holds right now</h4>
            <table className="table">
              <thead><tr><th>Stock</th><th className="r">Target</th><th className="r">Shares</th><th className="r">Value</th></tr></thead>
              <tbody>{hs.map((s, i) => {
                const m = map[s.toLowerCase()]
                return (<tr key={s}><td><span className="dot" style={{ background: m?.color, border: '1px solid rgba(0,0,0,.15)', marginRight: 8 }} /><b>{m?.ticker ?? short(s)}</b> <span className="small muted">{m?.name}</span></td>
                  <td className="r num">{v.weights[i] / 100}%</td><td className="r num">{(Number(hb[i]) / 1e8).toFixed(4)}</td><td className="r num">{usd(fromUsdc(hu[i]))}</td></tr>)
              })}</tbody>
            </table>
            <p className="small muted">Prices mirror the Chainlink NAV feed of each Coinbase tokenized stock on Base mainnet. <a className="link" href={`${EXPLORER}/address/${addr}`} target="_blank" rel="noreferrer">Portfolio contract</a></p>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

function ExecuteRebalance({ vault, onDone }: { vault: `0x${string}`; onDone: () => void }) {
  const tx = useTx()
  return <div className="stackv" style={{ marginTop: 12 }}><div><button className="btn sm" disabled={tx.busy} onClick={async () => { await tx.send({ address: vault, abi: vaultAbi, functionName: 'executeRebalance' }, { done: 'Rebalanced.' }); onDone() }}>Run rebalance</button></div><TxStatus s={tx.status} /></div>
}

function InvestBox({ vault, usdc, allowance, balance, onDone }: { vault: `0x${string}`; usdc: `0x${string}`; allowance: bigint; balance: number; onDone: () => void }) {
  const { isConnected, chainId } = useAccount()
  const [amt, setAmt] = useState('100')
  const tx = useTx()
  const n = Number(amt) || 0
  const raw = n > 0 ? parseUnits(amt, 6) : 0n
  const needApprove = allowance < raw
  async function go() {
    if (needApprove) await tx.send({ address: usdc, abi: usdcAbi, functionName: 'approve', args: [vault, raw] }, { wallet: 'Step 1 of 2: allow the portfolio to use your USDC', done: 'Approved. Now confirm the deposit.' })
    await tx.send({ address: vault, abi: vaultAbi, functionName: 'deposit', args: [raw, 0n] }, { wallet: needApprove ? 'Step 2 of 2: confirm the deposit' : 'Confirm the deposit', pending: 'Buying every stock in the portfolio', done: `Invested ${usd(n)}. Your receipt is in the dashboard.` })
    onDone()
  }
  return (
    <div className="card stackv" style={{ background: 'var(--yellow)' }}>
      <h3>Invest</h3>
      <div className="field"><label htmlFor="amt">Amount in USDC</label><input id="amt" className="input amount" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ''))} /></div>
      <div className="row">{[25, 100, 500].map((x) => <button key={x} className="btn sm ghost" onClick={() => setAmt(String(x))}>${x}</button>)}<button className="btn sm ghost" onClick={() => setAmt(String(Math.floor(balance)))}>Max</button></div>
      <p className="small">You have {usd(balance)}. One deposit buys every stock at its target weight. No deposit fee; each trade pays the 0.10% market fee.</p>
      {!isConnected || chainId !== APP_CHAIN.id ? <ConnectButton /> :
        balance < 1 ? <FaucetButton /> :
          <button className="btn" disabled={tx.busy || n < 1 || n > balance} onClick={go}>{needApprove ? `Approve and invest ${usd(n, 0)}` : `Invest ${usd(n, 0)}`}</button>}
      <TxStatus s={tx.status} />
    </div>
  )
}

function WithdrawBox({ vault, shares, value, hwm, fee, isCurator, lockedUntil, onDone }: { vault: `0x${string}`; shares: bigint; value: number; hwm: number; fee: number; isCurator: boolean; lockedUntil: number; onDone: () => void }) {
  const [p, setP] = useState(100)
  const tx = useTx()
  const cost = (hwm * Number(shares)) / 1e18
  const gain = Math.max(0, value - cost)
  const estFee = isCurator ? 0 : gain * (fee / 100) * (p / 100)
  const locked = isCurator && Date.now() / 1000 < lockedUntil
  return (
    <div className="card stackv">
      <h3>Your position</h3>
      <div className="row between"><span>Worth now</span><b className="num" style={{ fontSize: 28, fontWeight: 300 }}>{usd(value)}</b></div>
      <div className="row between"><span>Above your high-water mark</span><b className={`num ${gain > 0 ? 'up' : ''}`}>{usd(gain)}</b></div>
      <div className="field"><label htmlFor="wp">Withdraw {p}%</label><input id="wp" type="range" min={1} max={100} value={p} onChange={(e) => setP(Number(e.target.value))} /></div>
      <p className="small">You get about <b>{usd(value * (p / 100) * 0.999 - estFee)}</b>. Curator fee: <b>{usd(estFee)}</b>{gain === 0 && ' because you are not above your high-water mark'}.</p>
      {locked ? <div className="notice">Your curator stake is locked until {date(lockedUntil)}.</div> :
        <button className="btn red" disabled={tx.busy} onClick={async () => { await tx.send({ address: vault, abi: vaultAbi, functionName: 'withdraw', args: [(shares * BigInt(p)) / 100n, 0n] }, { pending: 'Selling your slice of every stock', done: 'Withdrawn. USDC is in your wallet.' }); onDone() }}>Withdraw {p}%</button>}
      {isCurator && !locked && <p className="small">Taking out more than half of your seed closes the portfolio to new money and shows “curator exited”.</p>}
      <TxStatus s={tx.status} />
    </div>
  )
}

function CuratorTools({ vault, onDone }: { vault: `0x${string}`; onDone: () => void }) {
  const d = activeDeployment()
  const map = useStockMap()
  const [w, setW] = useState<Record<string, number>>({})
  const tx = useTx()
  const total = Object.values(w).reduce((a, b) => a + b, 0)
  const picked = Object.entries(w).filter(([, x]) => x > 0)
  return (
    <div className="card stackv" style={{ background: 'var(--ink)', color: '#fff' }}>
      <h3>Curator: announce a new mix</h3>
      <p className="small" style={{ opacity: .8 }}>Investors see the change straight away and it can only run after the notice period.</p>
      {d?.stocks.map((s) => (
        <div className="row between" key={s.address}><span>{map[s.address.toLowerCase()]?.ticker}</span><input className="input" style={{ width: 90 }} inputMode="numeric" value={w[s.address] ?? ''} placeholder="0" onChange={(e) => setW({ ...w, [s.address]: Number(e.target.value.replace(/\D/g, '')) || 0 })} aria-label={`Weight for ${s.symbol}`} /></div>
      ))}
      <p className={`small ${total === 100 ? '' : 'down'}`} style={{ color: total === 100 ? '#C8F169' : undefined }}>Total {total}%{total !== 100 && ', needs to be 100%'}</p>
      <div className="row">
        <button className="btn yellow" disabled={tx.busy || total !== 100 || picked.length < 2} onClick={async () => { await tx.send({ address: vault, abi: vaultAbi, functionName: 'queueRebalance', args: [picked.map(([a]) => a), picked.map(([, x]) => x * 100)] }, { done: 'Announced on-chain.' }); onDone() }}>Announce new mix</button>
        <button className="btn ghost" disabled={tx.busy} onClick={async () => { await tx.send({ address: vault, abi: vaultAbi, functionName: 'cancelRebalance' }, { done: 'Cancelled.' }); onDone() }}>Cancel pending</button>
      </div>
      <TxStatus s={tx.status} />
    </div>
  )
}

export function Create() {
  const d = activeDeployment()
  const map = useStockMap()
  const { address, isConnected, chainId } = useAccount()
  const [name, setName] = useState('')
  const [thesis, setThesis] = useState('')
  const [handle, setHandle] = useState('')
  const [fee, setFee] = useState(20)
  const [seed, setSeed] = useState('100')
  const [w, setW] = useState<Record<string, number>>({})
  const tx = useTx()
  const bal = useUsdc()
  const allowance = useReadContract({ address: d?.usdc, abi: usdcAbi, functionName: 'allowance', args: [address!, d?.factory!], chainId: APP_CHAIN.id, query: { enabled: !!address && !!d } })
  const prices = useReadContracts({ contracts: (d?.stocks ?? []).map((s) => ({ address: d!.market, abi: marketAbi, functionName: 'price', args: [s.address], chainId: APP_CHAIN.id })) as any, query: { enabled: !!d } })
  const picked = Object.entries(w).filter(([, x]) => x > 0)
  const total = picked.reduce((a, [, x]) => a + x, 0)
  const seedRaw = Number(seed) > 0 ? parseUnits(seed, 6) : 0n
  const problems = [
    !name && 'Give it a name',
    picked.length < 2 && 'Pick at least 2 stocks',
    picked.some(([, x]) => x < 5) && 'Each stock needs at least 5%',
    total !== 100 && `Weights add up to ${total}%, not 100%`,
    Number(seed) < 50 && 'Seed at least $50 of your own money',
    Number(seed) > fromUsdc(bal.data as bigint) && 'Not enough test USDC for that seed',
  ].filter(Boolean) as string[]
  const [created, setCreated] = useState<string>()

  async function publish() {
    if (((allowance.data as bigint) ?? 0n) < seedRaw) await tx.send({ address: d!.usdc, abi: usdcAbi, functionName: 'approve', args: [d!.factory, seedRaw] }, { wallet: 'Step 1 of 2: allow Stack to invest your seed', done: 'Approved. Now confirm publishing.' })
    const r = await tx.send({ address: d!.factory, abi: factoryAbi, functionName: 'createVault', args: [name, thesis, handle, picked.map(([a]) => a), picked.map(([, x]) => x * 100), fee * 100, seedRaw] }, { wallet: 'Confirm publishing your portfolio', pending: 'Publishing and buying your seed', done: 'Published.' })
    const log = r?.logs.find((l) => l.address.toLowerCase() === d!.factory.toLowerCase())
    if (log?.topics[1]) setCreated('0x' + log.topics[1].slice(26))
  }

  return (
    <AppShell>
      <div className="grid g2" style={{ gap: 40, alignItems: 'start' }}>
        <div className="stackv" style={{ gap: 22 }}>
          <h2>Publish a portfolio</h2>
          <div className="field"><label htmlFor="n">Name</label><input id="n" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="AI builders" /></div>
          <div className="field"><label htmlFor="t">What is it for? (investors read this first)</label><textarea id="t" className="input" rows={3} value={thesis} onChange={(e) => setThesis(e.target.value)} placeholder="Companies selling the picks and shovels of AI, held for at least a year." /></div>
          <div className="field"><label htmlFor="h">Your public handle (optional)</label><input id="h" className="input" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="yourname.base.eth or @yourname" /></div>
          <div className="field">
            <label>Stocks and weights (%)</label>
            {d?.stocks.map((s, i) => {
              const m = map[s.address.toLowerCase()]
              const p = Number((prices.data?.[i]?.result as bigint) ?? 0n) / 1e8
              return (
                <div key={s.address} className="row between" style={{ borderBottom: 'var(--thin)', padding: '8px 0' }}>
                  <span><span className="dot" style={{ background: m?.color, border: '1px solid rgba(0,0,0,.15)', marginRight: 8 }} /><b>{m?.ticker}</b> <span className="small muted">{m?.name} · ${p.toFixed(2)}</span></span>
                  <input className="input" style={{ width: 90 }} inputMode="numeric" value={w[s.address] ?? ''} placeholder="0" onChange={(e) => setW({ ...w, [s.address]: Number(e.target.value.replace(/\D/g, '')) || 0 })} aria-label={`Weight for ${m?.ticker}`} />
                </div>)
            })}
          </div>
          <div className="field"><label htmlFor="f">Your fee: {fee}% of investors' profit</label><input id="f" type="range" min={0} max={30} value={fee} onChange={(e) => setFee(Number(e.target.value))} /></div>
          <div className="field"><label htmlFor="s">Your own money in (USDC, min $50, locked 7 days)</label><input id="s" className="input amount" inputMode="decimal" value={seed} onChange={(e) => setSeed(e.target.value.replace(/[^0-9.]/g, ''))} /></div>
        </div>
        <div className="stackv" style={{ gap: 20, position: 'sticky', top: 100 }}>
          <div className="card stackv" style={{ background: 'var(--yellow)' }}>
            <span className="small">Preview</span>
            <h3>{name || 'Your portfolio'}</h3>
            <MixBar parts={picked.length ? picked.map(([a, x]) => ({ label: map[a.toLowerCase()]?.ticker ?? '', w: (x / Math.max(total, 100)) * 100, color: map[a.toLowerCase()]?.color ?? '#000' })) : [{ label: 'empty', w: 100, color: '#fff' }]} />
            <p className="small">{picked.map(([a, x]) => `${map[a.toLowerCase()]?.ticker} ${x}%`).join(', ') || 'Pick stocks on the left.'}</p>
            <p className="small">Fee {fee}% of profit, you keep 80% of it. Your ${seed || 0} seed buys the same mix and is shown to investors as your stake.</p>
          </div>
          {created ? (
            <div className="notice blue stackv"><b>Your portfolio is live.</b><Link className="btn yellow" to={`/app/p/${created}`}>Open it</Link></div>
          ) : !isConnected || chainId !== APP_CHAIN.id ? <ConnectButton /> : (
            <>
              {fromUsdc(bal.data as bigint) < 50 && <FaucetButton onDone={() => bal.refetch()} />}
              {problems.length > 0 && <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
              <button className="btn" disabled={tx.busy || problems.length > 0} onClick={publish}>Publish and invest ${seed || 0}</button>
              <TxStatus s={tx.status} />
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}

export function AppHome() {
  return <Dashboard />
}

export { Traction }
