import a from './artifacts.json'
type Art = { abi: any[]; bytecode: `0x${string}` }
const A = a as unknown as Record<string, Art>
export const marketAbi = A.StockMarket.abi
export const usdcAbi = A.TestUSDC.abi
export const stockAbi = A.TestStock.abi
export const factoryAbi = A.StackFactory.abi
export const vaultAbi = A.StackVault.abi
export const bytecode = { market: A.StockMarket.bytecode, usdc: A.TestUSDC.bytecode, factory: A.StackFactory.bytecode }
export const feedAbi = [
  { type: 'function', name: 'latestRoundData', stateMutability: 'view', inputs: [], outputs: [
    { name: 'roundId', type: 'uint80' }, { name: 'answer', type: 'int256' }, { name: 'startedAt', type: 'uint256' },
    { name: 'updatedAt', type: 'uint256' }, { name: 'answeredInRound', type: 'uint80' }] },
  { type: 'function', name: 'decimals', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint8' }] },
] as const
