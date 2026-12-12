import { useReadContract } from 'wagmi'
import { base } from 'wagmi/chains'
import { namehash } from 'viem'

// Basenames L2 resolver on Base mainnet. A curator handle like "amara.base.eth" is shown as verified
// only when that Basename resolves to the curator's own wallet.
const L2_RESOLVER = '0xC6d566A56A1aFf6508b41f6c90ff131615583BCD' as const
const abi = [{ name: 'addr', type: 'function', stateMutability: 'view', inputs: [{ name: 'node', type: 'bytes32' }], outputs: [{ type: 'address' }] }] as const

export function useBasenameVerified(handle: string, curator: string) {
  const name = handle.trim().toLowerCase().replace(/^@/, '')
  const isBase = name.endsWith('.base.eth')
  const { data } = useReadContract({ address: L2_RESOLVER, abi, functionName: 'addr', args: [isBase ? namehash(name) : '0x' + '0'.repeat(64) as `0x${string}`], chainId: base.id, query: { enabled: isBase, staleTime: 600_000 } })
  return isBase && !!data && (data as string).toLowerCase() === curator.toLowerCase()
}

export function CuratorName({ handle, curator, fallback }: { handle: string; curator: string; fallback: string }) {
  const ok = useBasenameVerified(handle, curator)
  return <>{handle || fallback}{ok && <span title="Basename verified: resolves to this curator's wallet on Base" style={{ marginLeft: 4 }}>✓</span>}</>
}
