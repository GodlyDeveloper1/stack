import { createConfig, http } from 'wagmi'
import { base, baseSepolia } from 'wagmi/chains'
import { coinbaseWallet, injected } from 'wagmi/connectors'
import { createPublicClient } from 'viem'

export const APP_CHAIN = baseSepolia

export const config = createConfig({
  chains: [baseSepolia, base],
  multiInjectedProviderDiscovery: true, // every installed browser wallet shows up in the picker (EIP-6963)
  connectors: [injected({ shimDisconnect: true }), coinbaseWallet({ appName: 'Stack', preference: 'all' })],
  transports: { [baseSepolia.id]: http('https://sepolia.base.org'), [base.id]: http('https://mainnet.base.org') },
})

export const mainnet = createPublicClient({ chain: base, transport: http('https://mainnet.base.org'), batch: { multicall: true } })

export const EXPLORER = 'https://sepolia.basescan.org'
export const MAINNET_EXPLORER = 'https://basescan.org'
