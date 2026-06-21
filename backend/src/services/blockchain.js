import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";
import { getBlockchainConfig } from "../config/blockchain.js";

dotenv.config();

const ABIS = {
  PropertyRegistry: [
    "function mintProperty(address,string,string,string) returns (uint256)",
    "function getProperty(uint256) view returns (address,string,string,string,uint256)",
    "function ownerOf(uint256) view returns (address)",
  ],
  UserVerification: [
    "function isVerified(address) view returns (bool)",
    "function verifyKyc(address,string)",
  ],
  RentalAgreement: ["function isRentDue(bytes32) view returns (bool)"],
};

let provider;
let signer;
let contracts = {};
let deployment = null;

export function loadContracts() {
  const config = getBlockchainConfig();

  if (!fs.existsSync(config.contractsPath)) {
    console.warn(
      `[${config.environment}] Contract addresses not found: ${config.contractsPath}`
    );
    console.warn(`Deploy with: cd contracts && npm run deploy:${config.environment}`);
    return null;
  }

  deployment = JSON.parse(fs.readFileSync(config.contractsPath, "utf8"));
  provider = new ethers.JsonRpcProvider(config.rpcUrl);

  if (process.env.DEPLOYER_PRIVATE_KEY) {
    const key = process.env.DEPLOYER_PRIVATE_KEY.startsWith("0x")
      ? process.env.DEPLOYER_PRIVATE_KEY
      : `0x${process.env.DEPLOYER_PRIVATE_KEY}`;
    signer = new ethers.Wallet(key, provider);
  }

  contracts = {};
  for (const [name, abi] of Object.entries(ABIS)) {
    if (deployment[name]) {
      contracts[name] = new ethers.Contract(
        deployment[name],
        abi,
        signer || provider
      );
    }
  }

  console.log(
    `Blockchain loaded: ${config.label} (chain ${config.chainId}) from ${config.contractsPath}`
  );

  return deployment;
}

export function getContract(name) {
  return contracts[name];
}

export function getDeployment() {
  return deployment;
}

export function hashKyc(value) {
  return ethers.id(value);
}
