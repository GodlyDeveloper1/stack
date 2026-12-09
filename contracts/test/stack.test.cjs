const { expect } = require("chai");
const chai = require("chai"); chai.use(require("chai-as-promised"));
const hre = require("hardhat");
const { parseUnits, getAddress } = require("viem");

const U = (n) => parseUnits(String(n), 6);
const P = (n) => parseUnits(String(n), 8);

async function setup() {
  const [deployer, curator, alice, bob, treasury] = await hre.viem.getWalletClients();
  const pub = await hre.viem.getPublicClient();
  const market = await hre.viem.deployContract("StockMarket");
  const usdc = await hre.viem.deployContract("TestUSDC", [market.address]);
  await market.write.setUsdc([usdc.address]);
  const z = "0x0000000000000000000000000000000000000001";
  await market.write.listStocks([
    ["Test NVIDIA", "Test Apple", "Test Tesla"],
    ["tNVDAc", "tAAPLc", "tTSLAc"],
    [z, z, z], [z, z, z],
    [P(180), P(250), P(350)],
  ]);
  const [nvda, aapl, tsla] = await market.read.allStocks();
  const factory = await hre.viem.deployContract("StackFactory", [usdc.address, market.address, treasury.account.address, U(50), 7n * 86400n, 600n]);
  for (const w of [curator, alice, bob]) await usdc.write.faucet({ account: w.account });
  const asC = { account: curator.account };
  await usdc.write.approve([factory.address, U(100)], asC);
  await factory.write.createVault(["AI Builders", "Chips and platforms", "@curator", [nvda, aapl], [6000, 4000], 2000, U(100)], asC);
  const [vaultAddr] = await factory.read.allVaults();
  const vault = await hre.viem.getContractAt("StackVault", vaultAddr);
  return { deployer, curator, alice, bob, treasury, pub, market, usdc, factory, vault, nvda, aapl, tsla };
}

const inc = (n) => hre.network.provider.send("evm_increaseTime", [n]).then(() => hre.network.provider.send("evm_mine"));

describe("Stack", () => {
  it("curator seed buys the basket at target weights and is locked", async () => {
    const { vault, curator, market, nvda, aapl } = await setup();
    const [s, bal, usd] = await vault.read.holdings();
    expect(Number(usd[0]) / 1e6).to.be.closeTo(60 * 0.999, 0.01);
    expect(Number(usd[1]) / 1e6).to.be.closeTo(40 * 0.999, 0.01);
    expect(await vault.read.sharesOf([curator.account.address])).to.equal(await vault.read.curatorSeedShares());
    await expect(vault.write.withdraw([1n, 0n], { account: curator.account })).to.be.rejectedWith("curator stake locked");
  });

  it("investor deposit gets fair shares and a receipt", async () => {
    const { vault, alice, usdc, factory } = await setup();
    const navBefore = await vault.read.navPerShare();
    await usdc.write.approve([vault.address, U(500)], { account: alice.account });
    await vault.write.deposit([U(500), 0n], { account: alice.account });
    const v = await vault.read.valueOf([alice.account.address]);
    expect(Number(v) / 1e6).to.be.closeTo(500 * 0.999, 0.05);
    const nav = await vault.read.navPerShare();
    expect(Number(nav)).to.be.closeTo(Number(navBefore), 2);
    const r = await factory.read.receipts([alice.account.address]);
    expect(r.length).to.equal(1);
    expect(r[0].kind).to.equal(0);
    expect(await vault.read.investorCount()).to.equal(2n);
  });

  it("no fee when the investor has not made money", async () => {
    const { vault, alice, usdc, market, nvda, aapl, curator } = await setup();
    await usdc.write.approve([vault.address, U(500)], { account: alice.account });
    await vault.write.deposit([U(500), 0n], { account: alice.account });
    await market.write.setPrices([[nvda, aapl], [P(150), P(240)]]); // market falls
    const cBefore = await usdc.read.balanceOf([curator.account.address]);
    const sh = await vault.read.sharesOf([alice.account.address]);
    await vault.write.withdraw([sh, 0n], { account: alice.account });
    expect(await usdc.read.balanceOf([curator.account.address])).to.equal(cBefore);
  });

  it("takes the fee only on profit above the high-water mark, split 80/20", async () => {
    const { vault, alice, usdc, market, nvda, aapl, curator, treasury } = await setup();
    await usdc.write.approve([vault.address, U(1000)], { account: alice.account });
    await vault.write.deposit([U(1000), 0n], { account: alice.account });
    await market.write.setPrices([[nvda, aapl], [P(216), P(300)]]); // +20%
    const c0 = await usdc.read.balanceOf([curator.account.address]);
    const t0 = await usdc.read.balanceOf([treasury.account.address]);
    const a0 = await usdc.read.balanceOf([alice.account.address]);
    const sh = await vault.read.sharesOf([alice.account.address]);
    await vault.write.withdraw([sh, 0n], { account: alice.account });
    const curFee = Number((await usdc.read.balanceOf([curator.account.address])) - c0) / 1e6;
    const stackFee = Number((await usdc.read.balanceOf([treasury.account.address])) - t0) / 1e6;
    const got = Number((await usdc.read.balanceOf([alice.account.address])) - a0) / 1e6;
    // profit ≈ 1000*0.999*1.2*0.999 - 999 ≈ 198.6 ; fee 20% ≈ 39.7 ; stack 20% of that ≈ 7.9
    expect(curFee + stackFee).to.be.closeTo(39.7, 0.5);
    expect(stackFee / (curFee + stackFee)).to.be.closeTo(0.2, 0.001);
    expect(got).to.be.closeTo(1197.6 - 39.7, 0.8);
  });

  it("high-water mark: no fee on recovering a loss", async () => {
    const { vault, alice, usdc, market, nvda, aapl, curator } = await setup();
    await usdc.write.approve([vault.address, U(1000)], { account: alice.account });
    await vault.write.deposit([U(1000), 0n], { account: alice.account });
    await market.write.setPrices([[nvda, aapl], [P(90), P(125)]]); // -50%
    await market.write.setPrices([[nvda, aapl], [P(179), P(249)]]); // back below entry
    const c0 = await usdc.read.balanceOf([curator.account.address]);
    const sh = await vault.read.sharesOf([alice.account.address]);
    await vault.write.withdraw([sh / 2n, 0n], { account: alice.account });
    expect(await usdc.read.balanceOf([curator.account.address])).to.equal(c0);
  });

  it("rebalance must wait for the notice period, then anyone can run it", async () => {
    const { vault, curator, alice, nvda, tsla } = await setup();
    await vault.write.queueRebalance([[nvda, tsla], [5000, 5000]], { account: curator.account });
    await expect(vault.write.executeRebalance({ account: alice.account })).to.be.rejectedWith("not ready");
    await expect(vault.write.queueRebalance([[nvda, tsla], [5000, 5000]], { account: alice.account })).to.be.rejectedWith("only curator");
    await inc(601);
    await vault.write.executeRebalance({ account: alice.account });
    const [s, w] = await vault.read.stocks();
    expect(s.map(getAddress)).to.deep.equal([nvda, tsla].map(getAddress));
    const [, , usd] = await vault.read.holdings();
    expect(Number(usd[0])).to.be.closeTo(Number(usd[1]), 2);
  });

  it("rejects bad mixes", async () => {
    const { factory, curator, usdc, nvda, aapl } = await setup();
    await usdc.write.approve([factory.address, U(500)], { account: curator.account });
    await expect(factory.write.createVault(["X", "", "", [nvda, aapl], [6000, 3000], 1000, U(100)], { account: curator.account })).to.be.rejectedWith("weights must total 100%");
    await expect(factory.write.createVault(["X", "", "", [nvda, aapl], [5000, 5000], 3500, U(100)], { account: curator.account })).to.be.rejectedWith("fee too high");
    await expect(factory.write.createVault(["X", "", "", [nvda, aapl], [5000, 5000], 1000, U(10)], { account: curator.account })).to.be.rejectedWith("seed below minimum");
  });

  it("curator pulling more than half their stake closes the vault to new money", async () => {
    const { vault, curator, alice, usdc } = await setup();
    await inc(7 * 86400 + 1);
    const seed = await vault.read.curatorSeedShares();
    await vault.write.withdraw([(seed * 6n) / 10n, 0n], { account: curator.account });
    expect(await vault.read.curatorExited()).to.equal(true);
    await usdc.write.approve([vault.address, U(10)], { account: alice.account });
    await expect(vault.write.deposit([U(10), 0n], { account: alice.account })).to.be.rejectedWith("curator exited");
  });

  it("investors can always withdraw, even after the curator exits", async () => {
    const { vault, curator, alice, usdc } = await setup();
    await usdc.write.approve([vault.address, U(100)], { account: alice.account });
    await vault.write.deposit([U(100), 0n], { account: alice.account });
    await inc(7 * 86400 + 1);
    const seed = await vault.read.curatorSeedShares();
    await vault.write.withdraw([seed, 0n], { account: curator.account });
    const sh = await vault.read.sharesOf([alice.account.address]);
    await vault.write.withdraw([sh, 0n], { account: alice.account });
    expect(await vault.read.totalShares()).to.equal(0n);
  });

  it("records a public track record and protocol stats", async () => {
    const { vault, factory, alice, usdc } = await setup();
    await usdc.write.approve([vault.address, U(100)], { account: alice.account });
    await vault.write.deposit([U(100), 0n], { account: alice.account });
    await inc(700);
    await vault.write.checkpoint({ account: alice.account });
    const h = await vault.read.history();
    expect(h.length).to.be.greaterThanOrEqual(2);
    const s = await factory.read.stats();
    expect(s[0]).to.equal(1n);
    expect(s[1]).to.equal(2n);
  });

  it("faucet drips once a day", async () => {
    const { usdc, alice } = await setup();
    await expect(usdc.write.faucet({ account: alice.account })).to.be.rejected;
  });
});
