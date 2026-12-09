import { useQuery } from '@tanstack/react-query'
import { useReadContract, useReadContracts } from 'wagmi'
import { mainnet } from './chain'
import { feedAbi, factoryAbi, vaultAbi } from './abi'
import { STOCKS } from './stocks'
import { activeDeployment } from './deployments'
import { APP_CHAIN } from './chain'

export type Nav = { ticker: string; price: number; updatedAt: number }

/** Live NAV for each stock, read straight from the Chainlink feeds on Base mainnet. */
export function useMainnetNav() {
  return useQuery({
    queryKey: ['nav'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const calls = STOCKS.flatMap((s) => [
        { address: s.feed, abi: feedAbi, functionName: 'latestRoundData' as const },
        { address: s.feed, abi: feedAbi, functionName: 'decimals' as const },
      ])
      const res = await mainnet.multicall({ contracts: calls as any, allowFailure: true })
      const out: Record<string, Nav> = {}
      STOCKS.forEach((s, i) => {
        const r = res[i * 2], d = res[i * 2 + 1]
        if (r.status === 'success' && d.status === 'success') {
          const v = r.result as readonly [bigint, bigint, bigint, bigint, bigint]
          out[s.ticker] = { ticker: s.ticker, price: Number(v[1]) / 10 ** Number(d.result), updatedAt: Number(v[3]) }
        }
      })
      return out
    },
  })
}

export const useDeployment = () => activeDeployment()

/** Map a test-stock address on the app chain back to its listing. */
export function useStockMap() {
  const d = activeDeployment()
  const m: Record<string, { symbol: string; ticker: string; name: string; color: string; mainnet: string; feed: string }> = {}
  d?.stocks.forEach((s) => {
    const info = STOCKS.find((x) => `t${x.symbol}` === s.symbol || x.symbol === s.symbol)
    if (info) m[s.address.toLowerCase()] = { ...info, symbol: s.symbol }
  })
  return m
}

export function useVaultList() {
  const d = activeDeployment()
  return useReadContract({ address: d?.factory, abi: factoryAbi, functionName: 'allVaults', chainId: APP_CHAIN.id, query: { enabled: !!d, refetchInterval: 15_000 } })
}

export type VaultSummary = {
  address: `0x${string}`; name: string; thesis: string; curator: `0x${string}`; fee: number
  nav: number; total: number; investors: number; exited: boolean; createdAt: number; lockedUntil: number
  seedShares: bigint; curatorShares: bigint; totalShares: bigint; stocks: `0x${string}`[]; weights: number[]
  history: { time: number; nav: number }[]; handle: string; earned: number
}

const FIELDS = ['name', 'thesis', 'curator', 'perfFeeBps', 'navPerShare', 'totalValue', 'investorCount', 'curatorExited', 'createdAt', 'curatorLockedUntil', 'curatorSeedShares', 'totalShares', 'stocks', 'history', 'feesEarned'] as const

export function useVaults(addresses?: readonly `0x${string}`[]) {
  const list = (addresses ?? []) as `0x${string}`[]
  const q = useReadContracts({
    contracts: list.flatMap((a) => FIELDS.map((f) => ({ address: a, abi: vaultAbi, functionName: f, chainId: APP_CHAIN.id }))) as any,
    query: { enabled: list.length > 0, refetchInterval: 15_000 },
  })
  const curators = list.map((_, i) => (q.data?.[i * FIELDS.length + 2]?.result as `0x${string}` | undefined))
  const d = activeDeployment()
  const extra = useReadContracts({
    contracts: list.flatMap((a, i) => [
      { address: a, abi: vaultAbi, functionName: 'sharesOf', args: [curators[i] ?? '0x0000000000000000000000000000000000000000'], chainId: APP_CHAIN.id },
      { address: d?.factory, abi: factoryAbi, functionName: 'handleOf', args: [curators[i] ?? '0x0000000000000000000000000000000000000000'], chainId: APP_CHAIN.id },
    ]) as any,
    query: { enabled: curators.every(Boolean) && list.length > 0, refetchInterval: 15_000 },
  })
  const vaults: VaultSummary[] = []
  if (q.data) {
    list.forEach((a, i) => {
      const r = (k: number) => q.data![i * FIELDS.length + k]?.result as any
      if (r(0) === undefined) return
      const [s, w] = (r(12) ?? [[], []]) as [`0x${string}`[], number[]]
      vaults.push({
        address: a, name: r(0), thesis: r(1), curator: r(2), fee: Number(r(3)) / 100,
        nav: Number(r(4)) / 1e6, total: Number(r(5)) / 1e6, investors: Number(r(6)), exited: r(7),
        createdAt: Number(r(8)), lockedUntil: Number(r(9)), seedShares: r(10) ?? 0n, totalShares: r(11) ?? 0n,
        stocks: s, weights: w.map(Number),
        history: ((r(13) ?? []) as { time: bigint; navPerShare: bigint }[]).map((h) => ({ time: Number(h.time), nav: Number(h.navPerShare) / 1e6 })),
        curatorShares: (extra.data?.[i * 2]?.result as bigint) ?? 0n, handle: (extra.data?.[i * 2 + 1]?.result as string) ?? '',
        earned: Number(r(14) ?? 0n) / 1e6,
      })
    })
  }
  return { vaults, isLoading: q.isLoading, refetch: q.refetch }
}

export const performance = (v: VaultSummary) => v.nav - 1 // every portfolio launches at $1.00 per share
export const skin = (v: VaultSummary) => (v.totalShares > 0n ? Number(v.curatorShares) / Number(v.totalShares) : 0)
