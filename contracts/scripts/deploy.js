const { ethers, upgrades, network } = require("hardhat");
const fs = require("fs");
const path = require("path");
const { getNetworkByHardhatName } = require("../config/networks");

async function main() {
  const netConfig = getNetworkByHardhatName(network.name);
  if (!netConfig) {
    throw new Error(`Unknown Hardhat network: ${network.name}. Use devnet, mainnet, or localhost.`);
  }

  if (netConfig.name === "mainnet") {
    const confirm = process.env.CONFIRM_MAINNET_DEPLOY;
    if (confirm !== "yes") {
      console.error("\n⚠️  MAINNET DEPLOY BLOCKED");
      console.error("   Test on devnet first:  npm run deploy:devnet");
      console.error("   To deploy mainnet:     CONFIRM_MAINNET_DEPLOY=yes npm run deploy:mainnet\n");
      process.exit(1);
    }
  }

  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log("\n========================================");
  console.log(` Environment: ${netConfig.label}`);
  console.log(` Network key: ${netConfig.name}`);
  console.log(` Chain ID:    ${netConfig.chainId}`);
  console.log(` Deployer:    ${deployer.address}`);
  console.log(` Balance:     ${ethers.formatEther(balance)} ${netConfig.nativeCurrency.symbol}`);
  console.log("========================================\n");

  if (balance === 0n) {
    throw new Error("Deployer has zero balance. Fund wallet from faucet (devnet) or exchange (mainnet).");
  }

  const PropertyRegistry = await ethers.getContractFactory("PropertyRegistry");
  const propertyRegistry = await upgrades.deployProxy(
    PropertyRegistry,
    [deployer.address],
    { kind: "uups", initializer: "initialize" }
  );
  await propertyRegistry.waitForDeployment();
  console.log("PropertyRegistry:", await propertyRegistry.getAddress());

  const EscrowPayment = await ethers.getContractFactory("EscrowPayment");
  const escrowPayment = await upgrades.deployProxy(
    EscrowPayment,
    [deployer.address],
    { kind: "uups", initializer: "initialize" }
  );
  await escrowPayment.waitForDeployment();
  console.log("EscrowPayment:", await escrowPayment.getAddress());

  const UserVerification = await ethers.getContractFactory("UserVerification");
  const userVerification = await upgrades.deployProxy(
    UserVerification,
    [deployer.address],
    { kind: "uups", initializer: "initialize" }
  );
  await userVerification.waitForDeployment();
  console.log("UserVerification:", await userVerification.getAddress());

  const OwnershipTransfer = await ethers.getContractFactory("OwnershipTransfer");
  const ownershipTransfer = await upgrades.deployProxy(
    OwnershipTransfer,
    [
      deployer.address,
      await propertyRegistry.getAddress(),
      await escrowPayment.getAddress(),
    ],
    { kind: "uups", initializer: "initialize" }
  );
  await ownershipTransfer.waitForDeployment();
  console.log("OwnershipTransfer:", await ownershipTransfer.getAddress());

  const RentalAgreement = await ethers.getContractFactory("RentalAgreement");
  const rentalAgreement = await upgrades.deployProxy(
    RentalAgreement,
    [deployer.address, await propertyRegistry.getAddress()],
    { kind: "uups", initializer: "initialize" }
  );
  await rentalAgreement.waitForDeployment();
  console.log("RentalAgreement:", await rentalAgreement.getAddress());

  const TRANSFER_AGENT_ROLE = ethers.keccak256(ethers.toUtf8Bytes("TRANSFER_AGENT_ROLE"));
  const OPERATOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("OPERATOR_ROLE"));

  await (await propertyRegistry.grantRole(TRANSFER_AGENT_ROLE, await ownershipTransfer.getAddress())).wait();
  await (await escrowPayment.grantRole(OPERATOR_ROLE, await ownershipTransfer.getAddress())).wait();
  console.log("Roles granted to OwnershipTransfer");

  const addresses = {
    environment: netConfig.name,
    network: netConfig.label,
    chainId: netConfig.chainId,
    rpcUrl: netConfig.rpcUrl,
    explorerUrl: netConfig.explorerUrl,
    isTestnet: netConfig.isTestnet,
    deployer: deployer.address,
    PropertyRegistry: await propertyRegistry.getAddress(),
    EscrowPayment: await escrowPayment.getAddress(),
    UserVerification: await userVerification.getAddress(),
    OwnershipTransfer: await ownershipTransfer.getAddress(),
    RentalAgreement: await rentalAgreement.getAddress(),
    deployedAt: new Date().toISOString(),
  };

  const envDir =
    netConfig.name === "localhost"
      ? path.join(__dirname, "..", "deployments", "local")
      : path.join(__dirname, "..", "deployments", netConfig.name);

  fs.mkdirSync(envDir, { recursive: true });

  const latestPath = path.join(envDir, "latest.json");
  const timestampedPath = path.join(
    envDir,
    `addresses-${Date.now()}.json`
  );
  const chainPath = path.join(
    __dirname,
    "..",
    "deployments",
    `addresses-${netConfig.chainId}.json`
  );

  const json = JSON.stringify(addresses, null, 2);
  fs.writeFileSync(latestPath, json);
  fs.writeFileSync(timestampedPath, json);
  fs.writeFileSync(chainPath, json);

  console.log("\n✅ Saved:");
  console.log(`   ${latestPath}`);
  console.log(`   ${chainPath}`);
  console.log("\nNext steps:");
  if (netConfig.name === "devnet") {
    console.log("   npm run sync:frontend:devnet");
    console.log("   cd ../backend && cp .env.devnet.example .env");
    console.log("   cd ../frontend && cp .env.devnet.example .env.local");
  }
  if (netConfig.name === "mainnet") {
    console.log("   npm run sync:frontend:mainnet");
    console.log("   Use backend/.env.mainnet.example for production");
  }
  console.log("");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
