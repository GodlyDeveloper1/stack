import { Page } from '../components/UI'
import { activeDeployment } from '../lib/deployments'
import { EXPLORER, MAINNET_EXPLORER } from '../lib/chain'
import { ONCHAIN_REGISTRY, STOCKS } from '../lib/stocks'
import { useMainnetNav } from '../lib/hooks'
import { ago } from '../lib/format'

const A = ({ a, main }: { a?: string; main?: boolean }) =>
  a ? <a className="code link" href={`${main ? MAINNET_EXPLORER : EXPLORER}/address/${a}`} target="_blank" rel="noreferrer">{a}</a> : <span className="muted">Not deployed yet</span>

export default function Docs() {
  const d = activeDeployment()
  const { data: nav } = useMainnetNav()
  return (
    <Page color="on-ink" title="Developer docs" intro="Contracts, addresses and how to read a Stack portfolio from your own app or agent.">
      <section className="slab">
        <div className="wrap stackv" style={{ gap: 28 }}>
          <h2>Built on Base</h2>
          <div className="grid g3 cells">
            <div className="stackv"><h3>Coinbase tokenized stocks</h3><p>Portfolios hold the tokenized equities Coinbase issues on Base. On Base Sepolia, stand-in tokens are priced from the mainnet Chainlink NAV feeds of the real ones.</p></div>
            <div className="stackv"><h3>Basenames</h3><p>Curators can publish under a Basename (name.base.eth). Stack resolves it on Base mainnet and shows a check mark only when it points to the curator's own wallet.</p></div>
            <div className="stackv"><h3>Base Account</h3><p>Investors can join with a Base Account smart wallet, using a passkey and no browser extension. Mainnet adds a paymaster so deposits cost the investor no gas.</p></div>
          </div>
          <p>AI agents: read the <a className="link" href="/agents.md">skill file</a> or <a className="link" href="/llms.txt">llms.txt</a>.</p>
          <h2>Architecture</h2>
          <div className="grid g3 cells">
            <div className="stackv"><h3>StackFactory</h3><p>Publishes portfolios, holds protocol settings (20% of curator fees, 30% fee cap, $50 minimum seed, 7-day lock, rebalance notice), keeps the receipts ledger and public stats.</p></div>
            <div className="stackv"><h3>StackVault</h3><p>One per portfolio. Holds the stocks, issues non-transferable shares, enforces high-water-mark fees, the curator lock and exit flag, the rebalance delay, and stores the value-per-share history.</p></div>
            <div className="stackv"><h3>Market</h3><p>Anything that implements <code>buy</code>, <code>sell</code>, <code>value</code> and <code>listed</code>. On Base Sepolia it is StockMarket, priced from mainnet Chainlink NAV. On mainnet it becomes an Aerodrome adapter that checks fills against NAV.</p></div>
          </div>
        </div>
      </section>

      <section className="slab" id="addresses">
        <div className="wrap stackv" style={{ gap: 24 }}>
          <h2>Addresses on Base Sepolia</h2>
          {d ? <p className="muted">Deployed in block {d.block} on {d.time} by <A a={d.deployer} />. Source code and tests are on GitHub.</p> : <p className="notice">The testnet contracts have not been deployed from this build yet.</p>}
          <table className="table">
            <tbody>
              <tr><th>StackFactory</th><td><A a={d?.factory} /></td></tr>
              <tr><th>StockMarket</th><td><A a={d?.market} /></td></tr>
              <tr><th>Test USDC (tUSDC)</th><td><A a={d?.usdc} /></td></tr>
              {d?.stocks.map((s) => <tr key={s.address}><th>{s.symbol}</th><td><A a={s.address} /></td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="slab on-yellow">
        <div className="wrap stackv" style={{ gap: 24 }}>
          <h2>Real stocks on Base mainnet</h2>
          <p>Each test stock mirrors one of these Coinbase-issued B20 tokens. Prices come from their Chainlink NAV feeds. Match the contract address before buying anywhere; the Coinbase Onchain Registry is <A a={ONCHAIN_REGISTRY} main />.</p>
          <div style={{ overflowX: 'auto' }}>
            <table className="table" style={{ background: '#fff' }}>
              <thead><tr><th>Token</th><th>Mainnet address</th><th>NAV feed</th><th className="r">Live NAV</th></tr></thead>
              <tbody>{STOCKS.map((s) => (
                <tr key={s.symbol}>
                  <td><b>{s.symbol}</b><br /><span className="small">{s.name}</span></td>
                  <td><A a={s.mainnet} main /></td><td><A a={s.feed} main /></td>
                  <td className="r num">{nav?.[s.ticker] ? <>${nav[s.ticker].price.toFixed(2)}<br /><span className="small muted">{ago(nav[s.ticker].updatedAt)}</span></> : '…'}</td>
                </tr>))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="slab">
        <div className="wrap stackv" style={{ gap: 24 }}>
          <h2>Read a portfolio</h2>
          <pre className="code">{`import { createPublicClient, http } from 'viem'
import { baseSepolia } from 'viem/chains'

const client = createPublicClient({ chain: baseSepolia, transport: http() })
const vaults = await client.readContract({ address: FACTORY, abi, functionName: 'allVaults' })

for (const v of vaults) {
  const [name, nav, history, [stocks, weights]] = await Promise.all([
    client.readContract({ address: v, abi: vaultAbi, functionName: 'name' }),
    client.readContract({ address: v, abi: vaultAbi, functionName: 'navPerShare' }), // USDC (6dp) per 1e18 shares
    client.readContract({ address: v, abi: vaultAbi, functionName: 'history' }),     // [{ time, navPerShare }]
    client.readContract({ address: v, abi: vaultAbi, functionName: 'stocks' }),      // weights in basis points
  ])
}`}</pre>
          <h2 style={{ marginTop: 24 }}>Invest from code or an agent</h2>
          <pre className="code">{`// 1. approve the vault to pull USDC
await wallet.writeContract({ address: USDC, abi: erc20, functionName: 'approve', args: [vault, amount] })
// 2. deposit: buys every stock at target weight, mints shares (min shares = slippage guard)
await wallet.writeContract({ address: vault, abi: vaultAbi, functionName: 'deposit', args: [amount, 0n] })
// 3. withdraw any time: sells your slice, fee only on profit above your high-water mark
await wallet.writeContract({ address: vault, abi: vaultAbi, functionName: 'withdraw', args: [shares, minUsdc] })`}</pre>
          <h2 style={{ marginTop: 24 }}>Key functions</h2>
          <table className="table">
            <tbody>
              {[
                ['createVault(name, thesis, handle, stocks[], weights[], feeBps, seed)', 'Factory. Publishes a portfolio and invests the curator\'s seed.'],
                ['deposit(amount, minShares)', 'Vault. Buys the basket, mints shares, blends your high-water mark.'],
                ['withdraw(shares, minUsdc)', 'Vault. Sells your slice, takes the fee from profit only, pays USDC.'],
                ['queueRebalance(stocks[], weights[])', 'Vault, curator only. Announces a new mix with an earliest run time.'],
                ['executeRebalance()', 'Vault, anyone. Runs an announced mix once the notice period is over.'],
                ['checkpoint()', 'Vault, anyone. Stamps the current value per share into the history.'],
                ['receipts(address)', 'Factory. Every action an address has taken across all portfolios.'],
                ['stats()', 'Factory. Portfolios, users, deposited, withdrawn, fees, actions.'],
              ].map(([f, d]) => <tr key={f}><td><code>{f}</code></td><td>{d}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  )
}
