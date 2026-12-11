// Verifies every STACK contract on Basescan (Base Sepolia) using the addresses in app/src/deployments.json.
// Usage (from the contracts folder):  ETHERSCAN_API_KEY=yourkey npm run verify
// Set DRY=1 to only print what would be verified.
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");
const { decodeFunctionData, parseAbiItem } = require("viem");

async function collect(d) {
  const pub = await hre.viem.getPublicClient();
  const read = (address, contract, functionName, args = []) =>
    hre.artifacts.readArtifact(contract).then((a) => pub.readContract({ address, abi: a.abi, functionName, args }));

  const jobs = [];
  jobs.push({ name: "StockMarket", address: d.market, args: [] });
  jobs.push({ name: "TestUSDC", address: d.usdc, args: [d.market] });

  for (const s of d.stocks) {
    const args = await Promise.all([
      read(s.address, "TestStock", "name"), read(s.address, "TestStock", "symbol"),
      read(s.address, "TestStock", "mainnetToken"), read(s.address, "TestStock", "mainnetNavFeed"),
    ]);
    jobs.push({ name: `TestStock ${s.symbol}`, contract: "src/TestAssets.sol:TestStock", address: s.address, args });
  }

  const f = (fn) => read(d.factory, "StackFactory", fn);
  jobs.push({ name: "StackFactory", address: d.factory, args: [d.usdc, d.market, await f("treasury"), await f("minSeed"), await f("lockSeconds"), await f("rebalanceDelay")] });

  // Each portfolio's constructor arguments come from the createVault call that published it.
  const factoryAbi = (await hre.artifacts.readArtifact("StackFactory")).abi;
  const logs = await pub.getLogs({
    address: d.factory,
    event: parseAbiItem("event VaultCreated(address indexed vault, address indexed curator, string name, uint16 perfFeeBps)"),
    fromBlock: BigInt(d.block || 0),
  });
  const lock = await f("lockSeconds");
  for (const log of logs) {
    const tx = await pub.getTransaction({ hash: log.transactionHash });
    if (tx.to?.toLowerCase() !== d.factory.toLowerCase()) { console.log(`skip ${log.args.vault}: published through another contract`); continue; }
    const { args: a } = decodeFunctionData({ abi: factoryAbi, data: tx.input });
    // createVault(name, thesis, handle, stocks, weights, perfFeeBps, seedAmount) -> StackVault(curator, name, thesis, stocks, weights, perfFeeBps, lock)
    jobs.push({ name: `StackVault "${a[0]}"`, contract: "src/Stack.sol:StackVault", address: log.args.vault, args: [log.args.curator, a[0], a[1], a[3], a[4], a[5], lock] });
  }
  return jobs;
}

async function main() {
  const file = process.env.DEPLOYMENTS || path.join(__dirname, "../../app/src/deployments.json");
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!d.factory) throw new Error(`No deployment found in ${file}. Deploy from /deploy first and paste the JSON there.`);
  if (!process.env.DRY && !process.env.ETHERSCAN_API_KEY) throw new Error("Set ETHERSCAN_API_KEY (free at etherscan.io/myapikey).");

  const jobs = await collect(d);
  let ok = 0;
  for (const j of jobs) {
    if (process.env.DRY) { console.log(j.name, j.address, JSON.stringify(j.args, (_, v) => (typeof v === "bigint" ? v.toString() : v))); continue; }
    try {
      await hre.run("verify:verify", { address: j.address, constructorArguments: j.args, ...(j.contract ? { contract: j.contract } : {}) });
      ok++;
    } catch (e) {
      const m = String(e.message || e);
      if (/already verified/i.test(m)) { ok++; console.log(`${j.name}: already verified`); } else console.log(`${j.name}: FAILED - ${m.split("\n")[0]}`);
    }
  }
  if (!process.env.DRY) console.log(`\nVerified ${ok} of ${jobs.length} contracts.`);
}

module.exports = { collect };
if (require.main === module) main().catch((e) => { console.error(e.message || e); process.exit(1); });
