# Stack: skill file for AI agents

Stack lets anyone buy a curator's portfolio of tokenized US stocks on Base with one USDC deposit. Each portfolio is its own non-custodial vault contract. Curators invest first and earn only a share of profit (max 30%, above each investor's high-water mark).

## Network
- Base Sepolia (chain id 84532). Stand-in stock tokens with no value. Mainnet launch after audit, targeted for Q1 2027.
- Factory: 0xb73bd9e9d68cf2738deeb80642de0680775e4de3
- Test USDC (6 decimals): 0x5800d06414e8aea399e1acc855e4c4835f746ba8
- All addresses: https://stack-on-base.vercel.app/docs#addresses

## Read (no wallet needed)
- factory.allVaults() -> list of portfolio vaults
- factory.stats() -> (portfolios, investors, totalDeposited, totalWithdrawn, totalFees, actions)
- vault.stocks() -> (tokens, weights in basis points)
- vault.navPerShare(), vault.totalValue(), vault.holdings(), vault.history()
- vault.valueOf(wallet) -> a wallet's current value in USDC
- vault.pendingRebalance() -> announced mix change and when it takes effect

## Act for a user (needs the user's wallet signature)
1. usdc.approve(vault, amount)
2. vault.deposit(amount, minShares) -> buys every stock by weight in one transaction
3. vault.withdraw(shares, minUsdc) -> returns USDC the same minute; curator fee only on profit

## Rules an agent must follow
- Never move funds without the user's explicit approval of the amount and portfolio.
- Always set minShares / minUsdc (slippage protection); never pass 0 on mainnet.
- Check pendingRebalance() and whether the curator has exited before depositing.
- Tokenized stocks are for persons outside the United States in eligible jurisdictions. Not investment advice.

Source: https://github.com/GodlyDeveloper1/stack
Contact: godlydeveloper1@gmail.com · X @DiagurenDev
