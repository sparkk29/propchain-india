export type BlockchainEnv = "devnet" | "mainnet";

export const BLOCKCHAIN_ENV: BlockchainEnv =
  process.env.NEXT_PUBLIC_BLOCKCHAIN_ENV === "mainnet" ? "mainnet" : "devnet";

export const NETWORKS = {
  devnet: {
    environment: "devnet" as const,
    chainId: 80002,
    chainIdHex: "0x13882",
    name: "Polygon Amoy (Devnet)",
    rpcUrl: "https://rpc-amoy.polygon.technology",
    explorerUrl: "https://amoy.polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    contractsFile: "/contracts/devnet.json",
  },
  mainnet: {
    environment: "mainnet" as const,
    chainId: 137,
    chainIdHex: "0x89",
    name: "Polygon (Mainnet)",
    rpcUrl: "https://polygon-rpc.com",
    explorerUrl: "https://polygonscan.com",
    nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
    contractsFile: "/contracts/mainnet.json",
  },
};

export function getActiveNetwork() {
  return NETWORKS[BLOCKCHAIN_ENV];
}
