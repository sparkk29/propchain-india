require("@nomicfoundation/hardhat-toolbox");
require("@openzeppelin/hardhat-upgrades");
require("dotenv").config();

const { networks: NET } = require("./config/networks");

function accounts() {
  const key = process.env.DEPLOYER_PRIVATE_KEY;
  return key ? [key.startsWith("0x") ? key : `0x${key}`] : [];
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    hardhat: {},
    localhost: {
      url: NET.localhost.rpcUrl,
      chainId: NET.localhost.chainId,
    },
    /** Devnet — Polygon Amoy. Use this for all testing. */
    devnet: {
      url: NET.devnet.rpcUrl,
      accounts: accounts(),
      chainId: NET.devnet.chainId,
    },
    /** Alias for devnet (backward compatible) */
    amoy: {
      url: NET.devnet.rpcUrl,
      accounts: accounts(),
      chainId: NET.devnet.chainId,
    },
    /** Mainnet — Polygon. Deploy only after devnet QA. */
    mainnet: {
      url: NET.mainnet.rpcUrl,
      accounts: accounts(),
      chainId: NET.mainnet.chainId,
    },
  },
  etherscan: {
    apiKey: {
      polygonAmoy: process.env.POLYGONSCAN_API_KEY || "",
      polygon: process.env.POLYGONSCAN_API_KEY || "",
    },
  },
};
