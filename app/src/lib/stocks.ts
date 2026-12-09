// Coinbase-issued tokenized stocks on Base mainnet that have a Chainlink NAV feed.
// Source: api.coinbase.com/v1/tokenized-stocks and /nav-feeds (checked 9 Dec 2026).
export type StockInfo = { symbol: string; ticker: string; name: string; mainnet: `0x${string}`; feed: `0x${string}`; color: string }

export const COLORS = { red: '#E4002B', yellow: '#FFD500', blue: '#0038FF', ink: '#000000', paper: '#FFFFFF' }

export const STOCKS: StockInfo[] = [
  { symbol: 'NVDAc', ticker: 'NVDA', name: 'NVIDIA', mainnet: '0xb20000000000000000000078ee7ce2fE4908108C', feed: '0x04689a41629776563E6822F76f2e57D148d28513', color: COLORS.blue },
  { symbol: 'AAPLc', ticker: 'AAPL', name: 'Apple', mainnet: '0xb200000000000000000000C2e324d24d7eEcd1fb', feed: '0x787f13dEa48Db0897CbCDD985de77809D837F988', color: COLORS.red },
  { symbol: 'TSLAc', ticker: 'TSLA', name: 'Tesla', mainnet: '0xb2000000000000000000001e800a7f5189430cD0', feed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4', color: COLORS.yellow },
  { symbol: 'GOOGLc', ticker: 'GOOGL', name: 'Alphabet', mainnet: '0xb2000000000000000000002D0BA3164cc74f58B7', feed: '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2', color: COLORS.ink },
  { symbol: 'METAc', ticker: 'META', name: 'Meta Platforms', mainnet: '0xb2000000000000000000008bC8786B856E61707C', feed: '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D', color: COLORS.blue },
  { symbol: 'CRCLc', ticker: 'CRCL', name: 'Circle Internet Group', mainnet: '0xB20000000000000000000019f6E7C675b73C2e4D', feed: '0x0231cF2635D1E17bB5c2462cc7504Ba1fBd61f33', color: COLORS.red },
]

export const byTicker = (t: string) => STOCKS.find((s) => s.ticker === t || s.symbol === t || `t${s.symbol}` === t)
export const ONCHAIN_REGISTRY = '0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD'
