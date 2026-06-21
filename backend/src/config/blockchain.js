import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {'devnet' | 'mainnet'} */
export const BLOCKCHAIN_ENV = process.env.BLOCKCHAIN_ENV || "devnet";

const CONFIG = {
  devnet: {
    chainId: 80002,
    rpcUrl: process.env.DEVNET_RPC_URL || "https://rpc-amoy.polygon.technology",
    explorerUrl: "https://amoy.polygonscan.com",
    contractsPath:
      process.env.CONTRACTS_PATH ||
      path.join(__dirname, "../../../contracts/deployments/devnet/latest.json"),
    label: "Polygon Amoy (Devnet)",
  },
  mainnet: {
    chainId: 137,
    rpcUrl: process.env.MAINNET_RPC_URL || "https://polygon-rpc.com",
    explorerUrl: "https://polygonscan.com",
    contractsPath:
      process.env.CONTRACTS_PATH ||
      path.join(__dirname, "../../../contracts/deployments/mainnet/latest.json"),
    label: "Polygon (Mainnet)",
  },
};

export function getBlockchainConfig() {
  const env = BLOCKCHAIN_ENV === "mainnet" ? "mainnet" : "devnet";
  return { environment: env, ...CONFIG[env] };
}
