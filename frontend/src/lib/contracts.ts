import { getActiveNetwork, BLOCKCHAIN_ENV } from "@/config/networks";

export const CHAIN_ID = getActiveNetwork().chainId;
export const BLOCKCHAIN_ENVIRONMENT = BLOCKCHAIN_ENV;

export type DeploymentAddresses = {
  environment: string;
  chainId: number;
  PropertyRegistry: string;
  OwnershipTransfer: string;
  RentalAgreement: string;
  UserVerification: string;
  EscrowPayment?: string;
};

let cachedDeployment: DeploymentAddresses | null = null;

/** Load from public/contracts/{env}.json (synced after deploy) or env vars */
export async function loadDeployment(): Promise<DeploymentAddresses> {
  if (cachedDeployment) return cachedDeployment;

  const network = getActiveNetwork();
  try {
    const res = await fetch(network.contractsFile);
    if (res.ok) {
      cachedDeployment = await res.json();
      return cachedDeployment!;
    }
  } catch {
    /* fall through to env */
  }

  cachedDeployment = {
    environment: BLOCKCHAIN_ENV,
    chainId: network.chainId,
    PropertyRegistry: process.env.NEXT_PUBLIC_PROPERTY_REGISTRY || "",
    OwnershipTransfer: process.env.NEXT_PUBLIC_OWNERSHIP_TRANSFER || "",
    RentalAgreement: process.env.NEXT_PUBLIC_RENTAL_AGREEMENT || "",
    UserVerification: process.env.NEXT_PUBLIC_USER_VERIFICATION || "",
  };
  return cachedDeployment;
}

export function getContractsSync() {
  return {
    PropertyRegistry:
      process.env.NEXT_PUBLIC_PROPERTY_REGISTRY || cachedDeployment?.PropertyRegistry || "",
    OwnershipTransfer:
      process.env.NEXT_PUBLIC_OWNERSHIP_TRANSFER || cachedDeployment?.OwnershipTransfer || "",
    RentalAgreement:
      process.env.NEXT_PUBLIC_RENTAL_AGREEMENT || cachedDeployment?.RentalAgreement || "",
    UserVerification:
      process.env.NEXT_PUBLIC_USER_VERIFICATION || cachedDeployment?.UserVerification || "",
  };
}

export const ABIS = {
  PropertyRegistry: [
    "function getProperty(uint256) view returns (address,string,string,string,uint256)",
    "function getOwnedProperties(address) view returns (uint256[])",
  ],
  OwnershipTransfer: [
    "function initiatePurchase(bytes32,uint256,uint256)",
    "function depositPurchase(bytes32) payable",
    "function confirmTransfer(bytes32)",
    "function getDeal(bytes32) view returns (uint256,address,address,uint256,uint8)",
  ],
  RentalAgreement: [
    "function createAgreement(bytes32,uint256,address,uint256,uint256,string)",
    "function signAgreement(bytes32)",
    "function payRent(bytes32) payable",
  ],
  UserVerification: [
    "function submitKyc(bytes32,bytes32)",
    "function isVerified(address) view returns (bool)",
  ],
};
