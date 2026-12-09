import raw from '../deployments.json'
export type Deployment = {
  chainId: number; deployer: `0x${string}`; block: number; time: string
  market: `0x${string}`; usdc: `0x${string}`; factory: `0x${string}`
  stocks: { symbol: string; address: `0x${string}` }[]
}
const d = raw as Partial<Deployment>
export const DEPLOYMENT: Deployment | null = d && d.factory ? (d as Deployment) : null

// Lets the operator try a fresh deployment before committing it to deployments.json.
export function activeDeployment(): Deployment | null {
  try {
    const local = localStorage.getItem('stack.deployment')
    if (local) return JSON.parse(local)
  } catch { /* storage unavailable */ }
  return DEPLOYMENT
}
