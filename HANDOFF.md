# STACK: full project handoff

Read this file first. It is written so that any developer or AI assistant can pick up the project without asking the owner to explain it again. It covers what STACK is, why it is built this way, how the code fits together, what is done, what is left, and the owner's working rules.

Last updated: 11 December 2026 (afternoon).

---

## 1. Quick facts

| | |
|---|---|
| Project | **STACK**: copy-invest in curated portfolios of tokenized US stocks on Base |
| Hackathon | **Base "Stocks Maxxing" season** (base.org/stocksmaxxing) |
| Track | Programmable Stock Markets (can also enter Meme & Community through the public curator leaderboard) |
| Deadline | **12 December 2026**. The rules give no time of day; times are UTC and the sponsor's system clock is official. Plan to submit by the evening of 11 Dec. |
| Network | Base Sepolia testnet (chain id 84532). The rules say testnet entries are not judged less favorably, so nothing is spent on mainnet. |
| Owner | Eazi (Oladokun Olumide), GitHub `GodlyDeveloper1`, email godlydeveloper1@gmail.com. The site credits Diaguren Labs (RC 9187158), Lagos. |
| Local folder | `~/Documents/Godlyfiles/stack` (= `/Users/godlydeveloper/Documents/Godlyfiles/stack`) |
| Repo | `github.com/GodlyDeveloper1/stack` (pushed 11 Dec) |
| Live site | https://stack-on-base.vercel.app (Vercel, root directory `app`, auto-deploys on every push to `main`) |
| Owner's machine | 2018 Intel MacBook Pro, **no Homebrew**, VS Code + Terminal, Node/npm available |
| Status | Code finished and tested. On GitHub and live on Vercel. **Contracts deployed on Base Sepolia (11 Dec); not verified, not submitted.** See section 9. |

---

## 2. Owner's rules (follow these always)

1. **Never put a private key in Terminal**, a `.env` file or any script. All on-chain actions go through a browser wallet (OKX Wallet or MetaMask). That is why the contracts are deployed from a web page (`/deploy`) and not from a Hardhat script.
2. **State exact costs before anything is spent.** Everything in this project uses free testnet ETH and test tokens, so it costs nothing real. Say so explicitly.
3. **Never add AI or Claude attribution to git commits** (no `Co-Authored-By` lines and no "generated with" lines). Commits go under the owner's name.
4. When telling the owner to create or edit a file, **always give the folder path** (for example, "in `~/Documents/Godlyfiles/stack/app/src/`").
5. The owner is still learning (beginner in C#, comfortable with ML/Python). When giving code, **explain what each function and piece does**.

---

## 3. The idea and why it looks like this

### The product
- **Curators** publish a portfolio: a mix of tokenized stocks with target weights (for example NVDA 40%, AAPL 25%, GOOGL 20%, TSLA 15%), a name, a one-line thesis and a performance fee.
- **Investors** buy the whole portfolio with **one USDC deposit**. The vault contract buys every stock at its target weight in the same transaction. They can withdraw any time and receive USDC back.
- A **public leaderboard** ranks curators by their on-chain track record.

### What makes it different (the pitch to judges)
Research on 10 Dec found many entries already doing baskets and manager fees: BEAVII (stock ETF with a 5% yearly fee minted as shares), Stockmix (creator indexes with a creator fee), Tranche (shared USDC vault with a deposit fee), MAXXAGENT, MaxxBaskets, Bellwise, plus about six AI-agent portfolio entries. More than 200 teams applied. So STACK adds **two rules enforced by the contract** that none of them have:

1. **Curators must invest alongside followers (skin in the game).** Publishing a portfolio requires the curator to put in at least $50 of their own money, locked for 7 days. If the curator later pulls out more than half of that stake, the vault sets `curatorExited = true`, emits `CuratorExited`, and refuses new deposits. The app shows a "curator exited" warning.
2. **Curators are paid only from profit.** No management or deposit fee. The fee is a share (max 30%) of each investor's gain **above their own high-water mark**, charged only when they withdraw. Lose money, pay nothing. Recovering a loss also pays nothing. STACK (the protocol) keeps 20% of the curator's fee; the curator gets 80%.

Supporting rules:
- **Rebalance notice:** a change of mix is announced on-chain (`queueRebalance`), and can only run after a delay (600 seconds on the testnet deployment, so it is demo-able). Anyone can run it after the delay. Investors see a yellow notice and can leave first.
- **On-chain track record:** each vault stores value-per-share checkpoints (`history()`), so the chart is not off-chain data.
- **Receipts:** the factory keeps a per-address ledger (`receipts(address)`) of deposits, withdrawals and rebalances.
- **No admin powers over funds:** no pause, no admin withdraw. Investors can always withdraw, even after the curator exits.

### The real stocks it mirrors
Coinbase issues tokenized stocks on Base mainnet as B20 tokens with a `c` suffix. The official API (`api.coinbase.com/v1/tokenized-stocks` and `/nav-feeds`) is read-only, needs no key and has no trading endpoints. Liquidity is on Aerodrome. They are only offered to eligible people outside the US, and mainnet trading is not needed for the hackathon.

So, like every other Sepolia entry, STACK deploys **test stand-in tokens** (`tNVDAc`, etc.) traded against **test USDC (`tUSDC`)** on a simple `StockMarket` contract. Their prices are copied from the **real Chainlink NAV feeds on Base mainnet**, read live in the browser. On mainnet, `StockMarket` would be replaced by an Aerodrome adapter behind the same `IMarket` interface.

| Test token | Real token (Base mainnet) | Chainlink NAV feed (Base mainnet) |
|---|---|---|
| tNVDAc (NVIDIA) | `0xb20000000000000000000078ee7ce2fE4908108C` | `0x04689a41629776563E6822F76f2e57D148d28513` |
| tAAPLc (Apple) | `0xb200000000000000000000C2e324d24d7eEcd1fb` | `0x787f13dEa48Db0897CbCDD985de77809D837F988` |
| tTSLAc (Tesla) | `0xb2000000000000000000001e800a7f5189430cD0` | `0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4` |
| tGOOGLc (Alphabet) | `0xb2000000000000000000002D0BA3164cc74f58B7` | `0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2` |
| tMETAc (Meta) | `0xb2000000000000000000008bC8786B856E61707C` | `0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D` |
| tCRCLc (Circle) | `0xB20000000000000000000019f6E7C675b73C2e4D` | `0x0231cF2635D1E17bB5c2462cc7504Ba1fBd61f33` |

Source of truth for these: `app/src/lib/stocks.ts`.

---

## 4. Folder layout

```
stack/
├── HANDOFF.md            ← this file
├── README.md             ← public README for judges (has "_add Vercel URL_" placeholders)
├── SUBMISSION.md         ← submission checklist, ~100 s demo video script, X post draft
├── .gitignore            ← node_modules, dist, contracts/artifacts, contracts/cache, .vercel, .DS_Store
├── contracts/            ← Solidity + Hardhat 2 (JavaScript, CommonJS .cjs files)
│   ├── hardhat.config.cjs   compiler = npm `solc` 0.8.24 (solcjs, viaIR, optimizer 200); baseSepolia network (read-only, no key); Etherscan key from env
│   ├── package.json         scripts: compile, test, verify
│   ├── src/Stack.sol        IMarket interface, StackVault, StackFactory
│   ├── src/TestAssets.sol   TestUSDC, TestStock, StockMarket (testnet only)
│   ├── test/stack.test.cjs  11 tests (mocha + chai + hardhat-viem)
│   └── scripts/verify.cjs   verifies every deployed contract on Basescan
└── app/                  ← Vite 5 + React 18 + TypeScript + wagmi 2 + viem 2 + framer-motion + react-router 6
    ├── index.html, vite.config.ts, tsconfig.json
    ├── vercel.json          SPA rewrite (all routes → index.html)
    ├── public/favicon.svg
    └── src/
        ├── main.tsx            providers (wagmi, react-query) + all routes
        ├── styles.css          whole design system: modern monochrome Web3 look taken from popular Dribbble shots (black hero, white/grey sections, hairline borders, rounded bento cards, pill buttons, one lime accent #C8F169, Geist font). NO gradients (owner asked). Old class names on-red/on-blue/on-yellow are kept but now mean dark/dark/light-grey sections
        ├── deployments.json    ← EMPTY "{}" until the owner deploys. Paste the /deploy output here.
        ├── components/
        │   ├── Chrome.tsx      Logo, Nav, live price Ticker, Footer
        │   ├── Motion.tsx      HeroStack (animated falling blocks), DepositSplit (scroll "how it works"), Reveal
        │   ├── UI.tsx          useTx (send + wait + status), TxStatus, NeedWallet, MixBar, NavChart, CountUp, Page
        │   └── Wallet.tsx      WalletPicker (EIP-6963: lists every installed browser wallet + Coinbase Wallet; rendered with createPortal into <body>, because the nav's backdrop-filter traps position:fixed children), ConnectButton
        ├── lib/
        │   ├── chain.ts        wagmi config: Base Sepolia (app chain) + Base mainnet (prices); public RPCs; explorer URLs
        │   ├── stocks.ts       the 6 stocks, mainnet addresses, Chainlink feeds, brand colours
        │   ├── deployments.ts  loads deployments.json; activeDeployment() prefers a localStorage copy so a fresh deploy works before committing
        │   ├── artifacts.json  ABIs + bytecode of all 5 contracts (used by /deploy). Matches current source exactly (checked 11 Dec).
        │   ├── abi.ts          short ABIs (Chainlink aggregator etc.)
        │   ├── hooks.ts        useMainnetNav (reads Chainlink on mainnet), useStockMap, useVaultList, useVaults
        │   ├── format.ts       money/percent/address formatting
        │   └── content.tsx     shared copy (FAQ etc.)
        └── pages/
            ├── Home.tsx        landing: hero, how it works, Traction (live factory stats), TopPortfolios
            ├── Marketing.tsx   Investors, Curators, Security, Pricing, Faq, About, Terms, Privacy
            ├── Docs.tsx        developer docs (contracts, addresses, feeds, events)
            ├── Operate.tsx     Try (3-minute guided tour with test funds) and Deploy (operator deploy page + "sync prices")
            └── App.tsx         AppShell, FaucetButton, Explore, Leaderboard, Dashboard, History (receipts), Portfolio (/app/p/:address), Create (publish)
```

Note: `app/src/pages/app/` is an empty leftover folder and can be deleted. The `.git` folder contains leftover temp files from copying (`stale-HEAD-lock`, `stale-maintenance-lock`, `t05HKbQ`). They are harmless and can be deleted.

### Routes
`/` home · `/investors` · `/curators` · `/security` · `/pricing` · `/faq` · `/about` · `/terms` · `/privacy` · `/docs` · `/try` (guided tour) · `/deploy` (operator) · `/app` dashboard · `/app/explore` · `/app/leaderboard` · `/app/history` receipts · `/app/create` publish · `/app/p/:address` portfolio page · `*` 404.

---

## 5. Contracts in detail

All amounts: USDC and tUSDC have 6 decimals; stocks have 8 decimals (like the real B20 tokens); vault shares use 1e18 as the unit (`SHARE_UNIT`); prices in `StockMarket` have 8 decimals; weights and fees are in basis points (10,000 = 100%).

### `StackFactory` (in `Stack.sol`)
- Constructor: `(usdc, market, treasury, minSeed, lockSeconds, rebalanceDelay)`. The /deploy page uses `treasury = deployer wallet`, `minSeed = 50 USDC`, `lockSeconds = 7 days`, `rebalanceDelay = 600 s`.
- Constants: `protocolShareBps = 2000` (STACK keeps 20% of curator fees), `maxPerfFeeBps = 3000` (curator fee capped at 30% of profit).
- `createVault(name, thesis, handle, stocks[], weights[], perfFeeBps, seedAmount)`: deploys a new `StackVault`, pulls the curator's seed (needs a prior `approve`) and seeds it. The name must be 1–40 bytes. The handle (for example an X handle) is saved in `handleOf`.
- `record(...)`: only callable by vaults; appends to `receipts(who)` and updates stats.
- Views: `allVaults()`, `vaultsOf(curator)`, `receipts(who)`, `stats()` → `(vaultCount, users, totalDeposited, totalWithdrawn, totalFees, actions)`.
- Events: `VaultCreated(vault, curator, name, perfFeeBps)`, `Activity(vault, who, kind, usdc, fee)`. Receipt kinds: 0 deposit, 1 withdraw, 2 rebalance queued, 3 rebalance run.

### `StackVault` (in `Stack.sol`), one per portfolio
- State: `curator`, `perfFeeBps`, `name`, `thesis`, `createdAt`, `curatorLockedUntil`, `curatorExited`, `totalShares`, `sharesOf`, `highWaterMark` (per investor, USDC per 1e18 shares), `curatorSeedShares`, `investorCount`, `feesEarned`.
- `seed(amount)`: factory only, once.
- `deposit(amount, minShares)`: needs at least 1 USDC and must not be closed by curator exit. Buys every stock at its target weight through `market.buy`. Shares are priced at current value per share. The investor's high-water mark becomes the weighted average of the old mark and the entry price.
- `withdraw(shares, minUsdc)`: sells pro-rata. The curator is blocked until `curatorLockedUntil` ("curator stake locked"). The fee is applied only if `who != curator && nav > highWaterMark[who]`: `fee = gain × perfFeeBps`; 20% of it goes to the treasury and 80% to the curator. If the curator's shares drop below half of `curatorSeedShares`, the vault is marked exited.
- `queueRebalance(stocks, weights)` / `cancelRebalance()`: curator only. `executeRebalance()`: anyone, after `eta`.
- `_checkMix`: rejects bad mixes: 2 to 8 stocks, each at least 5%, weights must total 100%, only listed stocks, no duplicates.
- Views: `stocks()`, `pendingRebalance()`, `history()`, `totalValue()`, `navPerShare()`, `valueOf(who)`, `holdings()`.
- `nonReentrant` guard on deposit, withdraw and executeRebalance.

### `TestAssets.sol` (testnet only)
- `TestUSDC` ("Stack Test USDC", tUSDC): `faucet()` gives 1,000 tUSDC every 24 hours per address. The market can mint and burn.
- `TestStock`: an ERC20 with 8 decimals and immutable `market`, `mainnetToken`, `mainnetNavFeed`. Only the market mints or burns.
- `StockMarket`: owner = deployer, updater = deployer. `setUsdc` (once), `listStocks(names, symbols, mainnetTokens, feeds, prices)` deploys the TestStocks, `setPrices(stocks, prices)` (owner or updater only), `buy`, `sell`, `quoteBuy`, `quoteSell`, `value`, `allStocks`. Buying and selling mint and burn at the stored price (about 0.1% spread, see test 1).

### Tests (`contracts/test/stack.test.cjs`), all 11 passing as of 11 Dec
seed and lock · fair shares and receipt · no fee without profit · fee only above high-water mark, split 80/20 · no fee on recovering a loss · rebalance delay then anyone runs it · bad mixes rejected · curator exit closes deposits · investors can always withdraw after exit · track record and stats · faucet once a day.

---

## 6. How to run things (owner's Mac)

```bash
# Contracts: install, compile, test
cd ~/Documents/Godlyfiles/stack/contracts
npm install
npm test            # expects: 11 passing

# App: run locally
cd ~/Documents/Godlyfiles/stack/app
npm install
npm run dev         # http://localhost:5173
npm run build       # type-check + production build into app/dist
```

Notes:
- The compiler is the npm `solc` package (solcjs), wired up in `hardhat.config.cjs`, because installing Foundry with a piped install script was blocked in the original build environment. Do not switch to a native compiler download unless needed.
- `contracts/package-lock.json` was regenerated on 11 Dec because the old one was out of sync (`npm ci` failed). Use `npm install` if `npm ci` ever complains.

---

## 7. Deploying (browser wallet only, costs nothing real)

1. Get free **Base Sepolia test ETH** (about 0.01 is plenty) into OKX Wallet or MetaMask from the Coinbase faucet: `portal.cdp.coinbase.com/products/faucet` (other Base Sepolia faucets also work).
2. Run the app (`npm run dev` in `app/`), open **`http://localhost:5173/deploy`**, connect the wallet and switch to Base Sepolia.
3. Click **Deploy everything** and approve about **12 transactions**: deploy StockMarket → deploy TestUSDC → connect them → list the 6 test stocks at live mainnet prices → deploy StackFactory → claim tUSDC → approve the factory → publish 3 sample portfolios ("AI builders", "Steady giants", "Money rails", curator handle `@stack_curators`). Progress is saved in localStorage, so if it stops, pressing the button again resumes from the same step.
4. The page prints a JSON block. Paste it into **`~/Documents/Godlyfiles/stack/app/src/deployments.json`** (replacing `{}`), then commit. Shape:
   ```json
   { "chainId": 84532, "deployer": "0x…", "block": 123, "time": "2026-12-11 14:00 UTC",
     "market": "0x…", "usdc": "0x…", "factory": "0x…",
     "stocks": [{ "symbol": "tNVDAc", "address": "0x…" }, …] }
   ```
5. **Prices do not update by themselves.** They are set at listing and only change when the deployer wallet presses the **Sync prices from mainnet** button on `/deploy` (which calls `StockMarket.setPrices` with the live Chainlink values). Press it before recording the demo, and now and then so the charts move. An automatic updater would need a key on a server, which goes against rule 1, so it was not built.

### Verify contracts on Basescan (optional but looks good to judges)
After `deployments.json` is filled in:
1. Get a free API key at `etherscan.io/myapikey`. One Etherscan key also works for Basescan. **It is an API key, not a wallet key**, so it is safe to use in Terminal.
2. Run:
   ```bash
   cd ~/Documents/Godlyfiles/stack/contracts
   ETHERSCAN_API_KEY=yourkey npm run verify
   ```
   `scripts/verify.cjs` reads the addresses, looks up each constructor argument on-chain (each portfolio's original mix comes from the `createVault` transaction), and verifies StockMarket, TestUSDC, the 6 TestStocks, StackFactory and every StackVault. `DRY=1 npm run verify` only prints what it would do. Portfolios published later can be verified by running it again. Already-verified contracts are skipped.

### Publish
```bash
# create an EMPTY public repo named "stack" at github.com/new first (no README)
cd ~/Documents/Godlyfiles/stack
git remote add origin https://github.com/GodlyDeveloper1/stack.git
git push -u origin main

cd app
npx vercel --prod      # log in when asked; project root = app/
```
Then replace "_add Vercel URL_" and "_add X post link_" in `README.md`.

---

## 8. Hackathon submission requirements

- **Public X post with a video demo tagging @buildonbase**, then submit the **official form** with that post's link and the chosen track(s). The form is the "Apply Now" Google Form on base.org/stocksmaxxing. The owner must check their email for the application confirmation; no AI can see it.
- State what was built during the quest: all code was written on 9–11 Dec 2026, using open-source OpenZeppelin, viem, wagmi, React and framer-motion.
- The entrant must be 18 or older and not in an OFAC-sanctioned region.
- **Do not claim endorsement** by Base, Coinbase or the listed companies. The site and README already carry disclaimers: test tokens have no value, are not securities and are not issued by Coinbase.
- The demo script (about 100 seconds) and X post draft are in `SUBMISSION.md`.

---

## 9. Status and what's left (in order)

| # | Task | Who | Status |
|---|---|---|---|
| 1 | Contracts written + 11 tests | done | ✅ |
| 2 | Website + app (19 routes), builds cleanly | done | ✅ |
| 3 | README, SUBMISSION kit, this handoff | done | ✅ |
| 4 | Basescan verify script (`npm run verify`) | done | ✅ (not yet run against a live deployment) |
| 5 | Deploy on Base Sepolia via `/deploy` (done 11 Dec 16:32 UTC, factory `0xb73bd9e9d68cf2738deeb80642de0680775e4de3`, deployer `0x1665Ea0A55F0995DC37818b0B362dEa13AEB5bC2`) | owner | ✅ |
| 6 | Paste JSON into `app/src/deployments.json`, commit | AI | ✅ |
| 7 | "Sync prices from mainnet" on /deploy | owner | ✅ (11 Dec; repeat before demo) |
| 8 | Verify contracts (`npm run verify`) | owner (needs free API key) | ⬜ |
| 9 | Push to GitHub `GodlyDeveloper1/stack` | owner | ✅ |
| 10 | Vercel deploy (https://stack-on-base.vercel.app), README link | owner + AI | ✅ |
| 11 | Click through the live site with a real wallet (nothing has run on a live chain yet) | owner + AI | ⬜ |
| 12 | Record demo video, X post tagging @buildonbase | owner | ⬜ |
| 13 | Submit the form (X link + track) | owner | ⬜ |
| — | Not built, listed as "next steps" on the site: publishing portfolios from X through **Bankr**; covering visitors' gas (needs a Coinbase developer API key / paymaster); mainnet Aerodrome adapter | — | future |

### Known gaps and risks to keep in mind
- Visitors taking the `/try` tour need a little Base Sepolia ETH for gas; the tour links to faucets.
- Testnet prices are static between manual syncs (see 7.5).
- The public RPCs `sepolia.base.org` and `mainnet.base.org` are rate-limited. If the live site gets slow or errors, add a free RPC URL (Alchemy, QuickNode or Coinbase CDP) in `app/src/lib/chain.ts`.
- The app bundle is large (about 900 kB JS chunk). It works, but code-splitting is a possible later improvement.

---

## 10. History of decisions

- **~4–5 Dec:** the owner was picking an idea for Stocks Maxxing and wanted "a quiet but real pain point on Base that a sincere judge would pick".
- **10 Dec:** research showed plain STACK (curated baskets + manager fee) was already built several times. Options offered: (1) STACK + skin-in-the-game + profit-only fees, (2) STACK as pitched, (3) a new idea. **The owner chose option 1.**
- **10 Dec (night):** full build done in a cloud workspace (Foundry install blocked, so solcjs + Hardhat), then copied into `Godlyfiles/stack` and committed under the owner's name with no AI attribution. A copy archive was left in `Godlyfiles/_to_delete` for the owner to delete.
- **11 Dec (afternoon):** pushed to GitHub; site live on Vercel at https://stack-on-base.vercel.app (project root `app`). Owner disliked the first look (primary-colour blocks), so the whole UI was restyled after popular Dribbble "web3 landing page" shots: monochrome, black hero, rounded bento cards, pill buttons, one lime accent, Geist font, **no gradients**. Fixed the wallet pop-up being stuck at the top of the page (moved into a portal). Owner prefers short answers and low token use.
- **11 Dec (morning):** checked the folder; tests (11/11) and app build pass; app bytecode matches the source. Fixed the out-of-sync `contracts/package-lock.json` and the placeholder `npm test` script. Added `npm run verify` (Basescan verification). Wrote this handoff.
