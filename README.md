# Stack

**Copy-invest in real portfolios of tokenized US stocks on Base.** Curators publish a portfolio of Coinbase tokenized stocks and must invest their own money in it first. Investors buy the whole portfolio with one USDC deposit and can withdraw any time. Curators are paid **only from investors' profit above a high-water mark**, never a yearly fee.

Built for **Base Stocks Maxxing** (Programmable Stock Markets track; also fits Meme & Community through the public curator leaderboard).

- App: https://stack-on-base.vercel.app
- Demo video: _add X post link_
- Network: Base Sepolia (testnet entries are judged equally per the official rules)

## What is new here

Several entries already let you buy a basket of tokenized stocks or charge a manager fee. Stack changes the incentives:

| | Typical basket / ETF entry | Stack |
|---|---|---|
| Curator pay | Management or deposit fee, paid win or lose | Share of profit above each investor's own high-water mark, only on withdrawal |
| Curator's money | Optional | Required seed (min $50), locked 7 days; pulling out more than half closes the portfolio and flags "curator exited" on-chain |
| Changing the mix | Instant | Announced on-chain, runs only after a notice period so investors can leave first |
| Track record | Off-chain chart | Value-per-share checkpoints stored in the vault contract |
| Receipts | Explorer only | Factory keeps a per-address receipts ledger (`receipts(address)`) |

## Repo layout

```
contracts/   Solidity + Hardhat tests (StackFactory, StackVault, StockMarket, TestUSDC, TestStock)
app/         Vite + React + wagmi site and app (landing, investor/curator pages, security, pricing,
             FAQ, live traction, 3-minute tour, dashboard, portfolios, publish flow, receipts,
             leaderboard, docs, about, terms, privacy, operator deploy page)
```

## Contracts

- **StackFactory**: publishes portfolios, fixed protocol settings (Stack keeps 20% of curator fees, curator fee cap 30%, min seed $50, 7-day curator lock, rebalance notice), receipts ledger, public stats.
- **StackVault**: one per portfolio. Buys every stock at target weights on deposit, sells pro-rata on withdraw, high-water-mark fees, curator lock and exit flag, timelocked rebalance, on-chain NAV history. No admin withdraw, no pause.
- **StockMarket** (testnet only): buys/sells test stocks against tUSDC at prices mirrored from each Coinbase tokenized stock's **Chainlink NAV feed on Base mainnet**. On mainnet it is replaced by an Aerodrome adapter behind the same `IMarket` interface.

Mirrored mainnet tokens (from `api.coinbase.com/v1/tokenized-stocks`): NVDAc, AAPLc, TSLAc, GOOGLc, METAc, CRCLc. Addresses and feeds are in `app/src/lib/stocks.ts` and on `/docs`.

### Tests

```
cd contracts && npm install && npm test
```
11 tests: seed and lock, fair shares and receipts, no fee on loss, fee only above high-water mark with 80/20 split, no fee on recovering a loss, rebalance delay, mix validation, curator exit closes deposits, investors can always withdraw, track record and stats, faucet limit.

## Run the app

```
cd app && npm install && npm run dev
```

## Deploy (no private keys)

1. Open `/deploy` in the running app, connect a browser wallet on Base Sepolia with ~0.01 test ETH.
2. Press **Deploy everything**. It deploys the market, tUSDC, lists 6 stocks at live mainnet NAV, deploys the factory and publishes 3 sample portfolios (about 12 wallet confirmations). It resumes if interrupted.
3. Paste the JSON it prints into `app/src/deployments.json`, commit, and redeploy the site.
4. Optional: verify everything on Basescan with a free Etherscan API key (not a wallet key):
   `cd contracts && ETHERSCAN_API_KEY=yourkey npm run verify`

## Built during the quest

All code in this repository was written on 9 December 2026 during the Stocks Maxxing season. Open-source dependencies: OpenZeppelin Contracts, viem, wagmi, React, framer-motion.

## Disclaimers

Test tokens have no value, are not securities, are not issued by Coinbase and confer no rights in any company. Coinbase tokenized stocks are offered only to eligible persons outside the United States. Not affiliated with or endorsed by Base, Coinbase or any listed company. Not investment advice.

© 2026 Diaguren Labs
