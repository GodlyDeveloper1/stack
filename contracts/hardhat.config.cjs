require("@nomicfoundation/hardhat-viem");
require("@nomicfoundation/hardhat-verify");
const { subtask } = require("hardhat/config");
const { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } = require("hardhat/builtin-tasks/task-names");

// Compile with the npm `solc` package (no native compiler download needed).
subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async () => ({
  compilerPath: require.resolve("solc/soljson.js"), isSolcJs: true, version: "0.8.24", longVersion: "0.8.24+commit.e11b9ed9",
}));

module.exports = {
  solidity: { version: "0.8.24", settings: { optimizer: { enabled: true, runs: 200 }, viaIR: true } },
  paths: { sources: "./src", tests: "./test" },
  // Read-only network entry: used only to look up deployed contracts and verify them. No private key here.
  networks: { baseSepolia: { url: "https://sepolia.base.org", chainId: 84532 } },
  // Free Etherscan API key (etherscan.io/myapikey), one key works for Basescan too. Pass it as an env variable.
  etherscan: { apiKey: process.env.ETHERSCAN_API_KEY || "" },
  sourcify: { enabled: false },
};
