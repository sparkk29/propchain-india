/**
 * Post-deploy smoke test on devnet (or any deployed network).
 * Usage: npx hardhat run scripts/smoke-test-devnet.js --network devnet
 */
const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");
const { getNetworkByHardhatName } = require("../config/networks");

async function main() {
  const netConfig = getNetworkByHardhatName(network.name);
  const envName = netConfig?.name === "mainnet" ? "mainnet" : netConfig?.name === "localhost" ? "local" : "devnet";

  const deploymentPath = path.join(__dirname, "..", "deployments", envName, "latest.json");
  if (!fs.existsSync(deploymentPath)) {
    throw new Error(`No deployment at ${deploymentPath}. Run npm run deploy:${envName} first.`);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const [signer] = await ethers.getSigners();

  const registry = await ethers.getContractAt(
    "PropertyRegistry",
    deployment.PropertyRegistry,
    signer
  );
  const verification = await ethers.getContractAt(
    "UserVerification",
    deployment.UserVerification,
    signer
  );

  console.log(`Smoke test on ${deployment.network} (chain ${deployment.chainId})`);

  const ADMIN = ethers.keccak256(ethers.toUtf8Bytes("ADMIN_ROLE"));
  const hasAdmin = await registry.hasRole(ADMIN, signer.address);
  console.log("Deployer has ADMIN_ROLE:", hasAdmin);

  const tx = await registry.mintProperty(
    signer.address,
    "ipfs://smoke-test/metadata",
    "QmSmokeTestDoc",
    "SMOKE-TEST-LEGAL-REF"
  );
  const receipt = await tx.wait();
  console.log("Mint tx:", receipt.hash);

  const nextId = await registry.nextPropertyId();
  const propertyId = nextId - 1n;
  const owner = await registry.ownerOf(propertyId);
  console.log("Minted property ID:", propertyId.toString(), "owner:", owner);

  const aadhaarHash = ethers.id("smoke-aadhaar");
  const panHash = ethers.id("smoke-pan");
  await (await verification.submitKyc(aadhaarHash, panHash)).wait();
  await (await verification.verifyKyc(signer.address, "SMOKE-KYC-REF")).wait();
  const verified = await verification.isVerified(signer.address);
  console.log("KYC verified:", verified);

  console.log("\n✅ Smoke test passed on", envName);
}

main().catch((e) => {
  console.error("❌ Smoke test failed:", e.message);
  process.exit(1);
});
