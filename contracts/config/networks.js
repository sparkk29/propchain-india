/**
 * Network definitions — use devnet for all testing; mainnet only after devnet sign-off.
 */
const networks = {
  devnet: {
    name: "devnet",
    label: "Polygon Amoy (Devnet)",
    hardhatNetwork: "devnet",
    chainId: 80002,
    rpcUrl: process.env.DEVNET_RPC_URL || "https://rpc-amoy.polygon.technology",
    explorerUrl: "https://amoy.polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    etherscanNetwork: "polygonAmoy",
    isTestnet: true,
  },
  mainnet: {
    name: "mainnet",
    label: "Polygon (Mainnet)",
    hardhatNetwork: "mainnet",
    chainId: 137,
    rpcUrl: process.env.MAINNET_RPC_URL || "https://polygon-rpc.com",
    explorerUrl: "https://polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    etherscanNetwork: "polygon",
    isTestnet: false,
  },
  localhost: {
    name: "localhost",
    label: "Hardhat Local",
    hardhatNetwork: "localhost",
    chainId: 31337,
    rpcUrl: "http://127.0.0.1:8545",
    explorerUrl: "",
    nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
    isTestnet: true,
  },
};

function getNetworkByHardhatName(hardhatNetwork) {
  if (hardhatNetwork === "devnet" || hardhatNetwork === "amoy") return networks.devnet;
  if (hardhatNetwork === "mainnet" || hardhatNetwork === "polygon") return networks.mainnet;
  if (hardhatNetwork === "localhost" || hardhatNetwork === "hardhat") return networks.localhost;
  const byChain = Object.values(networks).find((n) => n.hardhatNetwork === hardhatNetwork);
  return byChain || null;
}

function getNetworkByChainId(chainId) {
  return Object.values(networks).find((n) => n.chainId === chainId) || null;
}

module.exports = { networks, getNetworkByHardhatName, getNetworkByChainId };
