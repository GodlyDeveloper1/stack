# Stack: submission kit

## Checklist (deadline Dec 12, 2026, UTC; aim to finish by Dec 11 evening)
- [ ] Confirm the "Apply Now" Google Form confirmation email from base.org/stocksmaxxing
- [ ] Contracts deployed on Base Sepolia via /deploy, JSON pasted into app/src/deployments.json
- [ ] Press "Sync prices from mainnet" on /deploy so test prices match today's mainnet NAV
- [ ] Contracts verified on Basescan (`ETHERSCAN_API_KEY=... npm run verify` in contracts/)
- [ ] Site live on Vercel, README links updated
- [ ] Public GitHub repo GodlyDeveloper1/stack
- [ ] Demo video recorded (under 2 minutes)
- [ ] Public X post with the video, tagging @buildonbase
- [ ] Submission Form: X post link + track "Programmable Stock Markets" (optionally a second entry in Meme & Community)
- [ ] In the form, state: all code written during the quest (Dec 9, 2026)

## Demo video script (about 100 seconds)

1. **Hook (0:00–0:10)**: Homepage hero, blocks dropping in. "Most of the world still buys US stocks one ticker at a time. Stack lets you copy a whole portfolio of tokenized stocks on Base in one deposit."
2. **The twist (0:10–0:25)**: Scroll to the blue section. "Two rules are written into the contract. Curators must invest their own money first, and they only get paid from your profit. Lose money, pay nothing."
3. **Try it (0:25–0:55)**: /try. Connect wallet (show the wallet picker), claim test USDC, invest $100 in "AI builders". "One confirmation buys all four stocks."
4. **Portfolio page (0:55–1:15)**: Show the on-chain track record, curator's own share, holdings priced from the Chainlink NAV feeds on Base mainnet, your position, and the withdraw panel showing the $0 fee because you are not above your high-water mark.
5. **Curator side (1:15–1:35)**: /app/create. Pick stocks, set a 20% fee, seed $100, publish. Then announce a rebalance and show the yellow notice investors see.
6. **Close (1:35–1:45)**: Leaderboard and docs. "Non-custodial, open source, live on Base Sepolia. Stack."

## X post draft

Stack: copy-invest in portfolios of tokenized US stocks on @base.

One deposit buys every stock in a curator's portfolio. Curators must put their own money in first, and they only earn from your profit. No profit, no fee.

Built for Stocks Maxxing @buildonbase

[video] https://stack-on-base.vercel.app
