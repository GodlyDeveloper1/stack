import { Link } from 'react-router-dom'

export const FAQ: { q: string; a: React.ReactNode }[] = [
  { q: 'What exactly am I buying?', a: <>A share of a portfolio contract on Base. The contract holds Coinbase-issued tokenized stocks (NVDAc, AAPLc and so on). Each of those tokens is a claim on a real share held by a regulated custodian. Your share of the portfolio is recorded on-chain and only you can withdraw it.</> },
  { q: 'Can Stack or the curator take my money?', a: <>No. The contracts have no admin withdraw function. A curator can only change the mix of stocks, and only after a public notice period. Withdrawals cannot be paused by anyone. Read the rules in plain words on the <Link className="link" to="/security">security page</Link>.</> },
  { q: 'How does the curator get paid?', a: <>Only from your profit. When you withdraw, the contract compares the value per share with your high-water mark, the best value you have already been charged on. If you are above it, the curator takes their fee from the gain only. If you are flat or down, the fee is zero.</> },
  { q: 'What stops a curator from dumping their own stake?', a: <>Their seed money is locked for 7 days. After that, if they pull out more than half of it, the portfolio closes to new money and shows “curator exited” to everyone. You can follow what a curator does with their own money, not what they say.</> },
  { q: 'Who can use Stack?', a: <>Anyone 18 or older outside the United States in a country where Coinbase tokenized stocks are available. Tokenized stocks on Base are offered under Regulation S and are not available to US persons. You need a wallet that works on Base.</> },
  { q: 'Is the track record real?', a: <>Every deposit, withdrawal and rebalance updates a value-per-share record stored inside the portfolio contract. Nobody can edit or delete it, including us. Screenshots can be faked, this cannot.</> },
  { q: 'What happens with dividends and stock splits?', a: <>Coinbase tokenized stocks reflect dividends and splits through a multiplier on the token, so the value of your slice keeps up automatically.</> },
  { q: 'Is the app live with real stocks?', a: <>The app you can try today runs on Base Sepolia, Base's test network, with stand-in tokens priced from the real Chainlink NAV feeds on Base mainnet. Mainnet launch swaps the test market for an Aerodrome route; the portfolio contract stays the same.</> },
]

export const FEES = {
  perfMax: 30,
  stackShare: 20,
  deposit: 0,
  withdraw: 0,
  trade: 0.1,
  minSeed: 50,
  lockDays: 7,
}
