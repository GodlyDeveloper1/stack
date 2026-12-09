import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAccount, useBalance, usePublicClient, useReadContract, useWalletClient } from 'wagmi'
import { parseUnits } from 'viem'
import { ConnectButton } from '../components/Wallet'
import { MixBar, TxStatus, useTx } from '../components/UI'
import { APP_CHAIN, EXPLORER } from '../lib/chain'
import { bytecode, factoryAbi, marketAbi, usdcAbi, vaultAbi } from '../lib/abi'
import { activeDeployment, type Deployment } from '../lib/deployments'
import { STOCKS } from '../lib/stocks'
import { useMainnetNav, useStockMap, useVaultList, useVaults, performance } from '../lib/hooks'
import { fromUsdc, pct, usd } from '../lib/format'
import { FaucetButton } from './App'

/* ───────────────────────────── 3-minute tour ───────────────────────────── */

export function Try() {
  const { address, isConnected, chainId } = useAccount()
  const d = activeDeployment()
  const eth = useBalance({ address, chainId: APP_CHAIN.id, query: { enabled: !!address, refetchInterval: 6_000 } })
  const usdcBal = useReadContract({ address: d?.usdc, abi: usdcAbi, functionName: 'balanceOf', args: [address!], chainId: APP_CHAIN.id, query: { enabled: !!address && !!d, refetchInterval: 6_000 } })
  const rec = useReadContract({ address: d?.factory, abi: factoryAbi, functionName: 'receipts', args: [address!], chainId: APP_CHAIN.id, query: { enabled: !!address && !!d, refetchInterval: 6_000 } })
  const { data: list } = useVaultList()
  const { vaults } = useVaults(list as `0x${string}`[] | undefined)
  const map = useStockMap()
  const tx = useTx()
  const [started] = useState(() => Date.now())
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])

  const receipts = (rec.data as any[]) ?? []
  const deposited = receipts.find((r) => r.kind === 0)
  const s1 = isConnected
  const s2 = s1 && chainId === APP_CHAIN.id && (eth.data?.value ?? 0n) > 0n
  const s3 = s2 && (fromUsdc(usdcBal.data as bigint) >= 1 || !!deposited)
  const s4 = !!deposited
  const current = !s1 ? 1 : !s2 ? 2 : !s3 ? 3 : !s4 ? 4 : 5
  const secs = Math.floor((now - started) / 1000)
  const options = vaults.filter((v) => !v.exited).sort((a, b) => performance(b) - performance(a)).slice(0, 3)

  async function invest(vault: `0x${string}`) {
    const amt = parseUnits('100', 6)
    await tx.send({ address: d!.usdc, abi: usdcAbi, functionName: 'approve', args: [vault, amt] }, { wallet: 'Step 1 of 2: allow the portfolio to use $100', done: 'Approved. Now confirm the deposit.' })
    await tx.send({ address: vault, abi: vaultAbi, functionName: 'deposit', args: [amt, 0n] }, { wallet: 'Step 2 of 2: confirm your $100 deposit', pending: 'Buying every stock in the portfolio', done: 'You own a slice of a real portfolio.' })
    rec.refetch(); usdcBal.refetch()
  }

  const Step = ({ n, title, children }: { n: number; title: string; children?: React.ReactNode }) => (
    <div className={`step ${current > n ? 'done' : current === n ? 'now' : ''}`}>
      <span className="n">{current > n ? '✓' : n}</span>
      <div className="stackv" style={{ gap: 12 }}><h3>{title}</h3>{current === n && children}</div>
    </div>
  )

  return (
    <div className="wrap" style={{ padding: '56px var(--gut) 96px' }}>
      <div className="grid g2" style={{ gap: 56, alignItems: 'start' }}>
        <div className="stackv" style={{ gap: 24, position: 'sticky', top: 110 }}>
          <h1 style={{ fontSize: 'clamp(44px,6vw,92px)' }}>Try Stack in 3 minutes.</h1>
          <p className="lead">Everything here is real on-chain activity on Base Sepolia, using test money with no value. You will own a slice of a real portfolio contract at the end.</p>
          <div className="big-num">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</div>
          {!d && <div className="notice red">The testnet contracts are not deployed from this build yet.</div>}
        </div>
        <div className="steps">
          <Step n={1} title="Connect a wallet"><p className="muted">Coinbase Wallet, MetaMask, Rabby or any wallet that works on Base.</p><div><ConnectButton /></div></Step>
          <Step n={2} title="Get on Base Sepolia with a little test ETH">
            {chainId !== APP_CHAIN.id ? <div><ConnectButton /></div> : (
              <>
                <p className="muted">Network fees on the test network are paid in test ETH. A free faucet gives you enough for hundreds of actions. This page moves on by itself once it arrives.</p>
                <div className="row">
                  <a className="btn yellow" href="https://portal.cdp.coinbase.com/products/faucet" target="_blank" rel="noreferrer">Coinbase faucet</a>
                  <a className="btn ghost" href="https://docs.base.org/base-chain/tools/network-faucets" target="_blank" rel="noreferrer">Other faucets</a>
                </div>
                <p className="small">Your address: <code>{address}</code></p>
              </>
            )}
          </Step>
          <Step n={3} title="Claim 1,000 test USDC"><FaucetButton onDone={() => usdcBal.refetch()} /></Step>
          <Step n={4} title="Invest $100 in a portfolio">
            <p className="muted">One deposit buys every stock in the portfolio. Pick one:</p>
            {options.map((v) => (
              <div key={v.address} className="card stackv" style={{ gap: 10 }}>
                <div className="row between"><h4>{v.name}</h4><span className={`num ${performance(v) >= 0 ? 'up' : 'down'}`}>{pct(performance(v), 1)}</span></div>
                <MixBar parts={v.stocks.map((a, i) => ({ label: map[a.toLowerCase()]?.ticker ?? '', w: v.weights[i] / 100, color: map[a.toLowerCase()]?.color ?? '#000' }))} />
                <div className="row between"><span className="small">Fee {v.fee}% of profit · curator owns {Math.round((Number(v.curatorShares) / Math.max(1, Number(v.totalShares))) * 100)}%</span><button className="btn sm" disabled={tx.busy} onClick={() => invest(v.address)}>Invest $100</button></div>
              </div>
            ))}
            <TxStatus s={tx.status} />
          </Step>
          <Step n={5} title="See your receipt, and know you can leave">
            <p className="muted">You invested {deposited ? usd(fromUsdc(deposited.usdc)) : ''} and the receipt is stored on-chain. Open the portfolio to watch it, or withdraw whenever you like.</p>
            <div className="row">
              <Link className="btn yellow" to={deposited ? `/app/p/${deposited.vault}` : '/app'}>Open my portfolio</Link>
              <Link className="btn ghost" to="/app/history">View receipts</Link>
            </div>
            <p className="small">Finished in {Math.floor(secs / 60)} min {secs % 60} s.</p>
          </Step>
        </div>
      </div>
    </div>
  )
}

/* ───────────────────────────── operator: deploy + price sync ───────────────────────────── */

const SAMPLES = [
  { name: 'AI builders', thesis: 'The companies selling the chips, clouds and phones that AI runs on. Held through the cycle, rebalanced rarely.', handle: '@stack_curators', mix: { NVDA: 40, AAPL: 25, GOOGL: 20, TSLA: 15 }, fee: 20, seed: 120 },
  { name: 'Steady giants', thesis: 'Three of the most profitable businesses on earth, weighted almost evenly. For people who want boring.', handle: '@stack_curators', mix: { AAPL: 35, GOOGL: 35, META: 30 }, fee: 10, seed: 100 },
  { name: 'Money rails', thesis: 'A bet that stablecoins become how the internet pays, paired with the compute behind it.', handle: '@stack_curators', mix: { CRCL: 50, NVDA: 25, META: 25 }, fee: 25, seed: 60 },
]

export function Deploy() {
  const { address, chainId } = useAccount()
  const { data: wallet } = useWalletClient({ chainId: APP_CHAIN.id })
  const client = usePublicClient({ chainId: APP_CHAIN.id })
  const nav = useMainnetNav()
  const tx = useTx()
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<Partial<Deployment> & { step?: number }>(() => { try { return JSON.parse(localStorage.getItem('stack.deploy.progress') || '{}') } catch { return {} } })
  const save = (p: typeof progress) => { setProgress(p); try { localStorage.setItem('stack.deploy.progress', JSON.stringify(p)) } catch { /* ignore */ } }
  const say = (m: string) => setLog((l) => [...l, m])
  const navReady = nav.data && STOCKS.every((s) => nav.data![s.ticker])
  const priceOf = (t: string) => BigInt(Math.round(nav.data![t].price * 1e8))

  async function deployContract(abi: any, bc: `0x${string}`, args: any[], label: string) {
    say(`Deploying ${label}… confirm in your wallet`)
    const hash = await (wallet as any).deployContract({ abi, bytecode: bc, args, account: address!, chain: APP_CHAIN })
    const r = await client!.waitForTransactionReceipt({ hash })
    say(`${label}: ${r.contractAddress}`)
    return { address: r.contractAddress as `0x${string}`, block: Number(r.blockNumber) }
  }
  async function write(args: any, label: string) {
    say(`${label}… confirm in your wallet`)
    const hash = await (wallet as any).writeContract({ ...args, account: address!, chain: APP_CHAIN })
    const r = await client!.waitForTransactionReceipt({ hash })
    if (r.status !== 'success') throw new Error(`${label} reverted`)
    say(`${label}: done`)
    return r
  }

  async function run() {
    setBusy(true)
    try {
      let p = { ...progress }
      if (!p.market) { const m = await deployContract(marketAbi, bytecode.market, [], 'StockMarket'); p = { ...p, market: m.address, block: m.block, deployer: address!, chainId: APP_CHAIN.id }; save(p) }
      if (!p.usdc) { const u = await deployContract(usdcAbi, bytecode.usdc, [p.market], 'TestUSDC'); p = { ...p, usdc: u.address }; save(p) }
      if ((p.step ?? 0) < 1) { await write({ address: p.market, abi: marketAbi, functionName: 'setUsdc', args: [p.usdc] }, 'Connect market to tUSDC'); p = { ...p, step: 1 }; save(p) }
      if ((p.step ?? 0) < 2) {
        await write({ address: p.market, abi: marketAbi, functionName: 'listStocks', args: [
          STOCKS.map((s) => `Stack Test ${s.name}`), STOCKS.map((s) => `t${s.symbol}`), STOCKS.map((s) => s.mainnet), STOCKS.map((s) => s.feed), STOCKS.map((s) => priceOf(s.ticker))] }, 'List 6 test stocks at live mainnet NAV')
        p = { ...p, step: 2 }; save(p)
      }
      const addrs = (await client!.readContract({ address: p.market!, abi: marketAbi, functionName: 'allStocks' })) as `0x${string}`[]
      p = { ...p, stocks: STOCKS.map((s, i) => ({ symbol: `t${s.symbol}`, address: addrs[i] })) }; save(p)
      if (!p.factory) { const f = await deployContract(factoryAbi, bytecode.factory, [p.usdc, p.market, address, 50_000_000n, 7n * 86400n, 600n], 'StackFactory'); p = { ...p, factory: f.address }; save(p) }
      if ((p.step ?? 0) < 3) { await write({ address: p.usdc, abi: usdcAbi, functionName: 'faucet', args: [] }, 'Claim tUSDC for sample portfolios'); p = { ...p, step: 3 }; save(p) }
      if ((p.step ?? 0) < 4) { await write({ address: p.usdc, abi: usdcAbi, functionName: 'approve', args: [p.factory, parseUnits('1000', 6)] }, 'Approve factory'); p = { ...p, step: 4 }; save(p) }
      for (let i = 0; i < SAMPLES.length; i++) {
        if ((p.step ?? 0) >= 5 + i) continue
        const s = SAMPLES[i]
        const entries = Object.entries(s.mix)
        const stockAddr = entries.map(([t]) => p.stocks![STOCKS.findIndex((x) => x.ticker === t)].address)
        await write({ address: p.factory, abi: factoryAbi, functionName: 'createVault', args: [s.name, s.thesis, s.handle, stockAddr, entries.map(([, w]) => w * 100), s.fee * 100, parseUnits(String(s.seed), 6)] }, `Publish sample “${s.name}”`)
        p = { ...p, step: 5 + i }; save(p)
      }
      const final: Deployment = { chainId: APP_CHAIN.id, deployer: address!, block: p.block!, time: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', market: p.market!, usdc: p.usdc!, factory: p.factory!, stocks: p.stocks! }
      localStorage.setItem('stack.deployment', JSON.stringify(final))
      save({ ...p, step: 99, time: final.time })
      say('All done. Copy the JSON below into app/src/deployments.json and redeploy the site.')
    } catch (e: any) {
      say(`Stopped: ${(e?.shortMessage || e?.message || String(e)).split('\n')[0]}. Press the button again to resume from this step.`)
    } finally { setBusy(false) }
  }

  const d = activeDeployment()
  async function syncPrices() {
    await tx.send({ address: d!.market, abi: marketAbi, functionName: 'setPrices', args: [d!.stocks.map((s) => s.address), STOCKS.map((s) => priceOf(s.ticker))] }, { done: 'Test prices now match mainnet NAV.' })
  }

  return (
    <div className="wrap" style={{ padding: '56px var(--gut) 96px' }}>
      <div className="stackv" style={{ gap: 24, maxWidth: 860 }}>
        <h2>Operator: deploy to Base Sepolia</h2>
        <p>Deploys every Stack contract from your browser wallet. No private key leaves your wallet. You need about 0.01 Base Sepolia test ETH; no real money is spent. Expect around 12 wallet confirmations. If anything stops, press the button again and it resumes.</p>
        <div className="row"><ConnectButton /></div>
        <div className="card stackv">
          <h4>Live mainnet NAV (prices the test stocks start at)</h4>
          <div className="row">{STOCKS.map((s) => <span key={s.ticker} className="pill">{s.ticker} {nav.data?.[s.ticker] ? `$${nav.data[s.ticker].price.toFixed(2)}` : '…'}</span>)}</div>
          {nav.isError && <p className="down">Could not read Base mainnet. Check your connection and reload.</p>}
        </div>
        <button className="btn yellow" disabled={busy || !wallet || chainId !== APP_CHAIN.id || !navReady || progress.step === 99} onClick={run}>{progress.market ? 'Resume deployment' : 'Deploy everything'}</button>
        {log.length > 0 && <pre className="code">{log.join('\n')}</pre>}
        {progress.step === 99 && <pre className="code">{JSON.stringify(JSON.parse(localStorage.getItem('stack.deployment') || '{}'), null, 2)}</pre>}
        {progress.market && <button className="btn sm ghost" onClick={() => { localStorage.removeItem('stack.deploy.progress'); localStorage.removeItem('stack.deployment'); setProgress({}) }}>Forget this deployment and start over</button>}
        {d && (
          <div className="card stackv">
            <h4>Keep test prices in line with mainnet</h4>
            <p className="small">Chainlink NAV feeds for tokenized stocks update while US markets are open. Run this after the market moves.</p>
            <div><button className="btn" disabled={tx.busy || !navReady} onClick={syncPrices}>Sync prices from mainnet</button></div>
            <TxStatus s={tx.status} />
            <p className="small">Factory: <a className="link code" href={`${EXPLORER}/address/${d.factory}`} target="_blank" rel="noreferrer">{d.factory}</a></p>
          </div>
        )}
      </div>
    </div>
  )
}
