const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("Property Management System", function () {
  let admin, seller, buyer, tenant;
  let propertyRegistry, escrowPayment, ownershipTransfer, rentalAgreement, userVerification;

  beforeEach(async function () {
    [admin, seller, buyer, tenant] = await ethers.getSigners();

    const PropertyRegistry = await ethers.getContractFactory("PropertyRegistry");
    propertyRegistry = await upgrades.deployProxy(PropertyRegistry, [admin.address], {
      kind: "uups",
    });

    const EscrowPayment = await ethers.getContractFactory("EscrowPayment");
    escrowPayment = await upgrades.deployProxy(EscrowPayment, [admin.address], { kind: "uups" });

    const UserVerification = await ethers.getContractFactory("UserVerification");
    userVerification = await upgrades.deployProxy(UserVerification, [admin.address], { kind: "uups" });

    const OwnershipTransfer = await ethers.getContractFactory("OwnershipTransfer");
    ownershipTransfer = await upgrades.deployProxy(
      OwnershipTransfer,
      [admin.address, await propertyRegistry.getAddress(), await escrowPayment.getAddress()],
      { kind: "uups" }
    );

    const RentalAgreement = await ethers.getContractFactory("RentalAgreement");
    rentalAgreement = await upgrades.deployProxy(
      RentalAgreement,
      [admin.address, await propertyRegistry.getAddress()],
      { kind: "uups" }
    );

    const TRANSFER_AGENT = ethers.keccak256(ethers.toUtf8Bytes("TRANSFER_AGENT_ROLE"));
    const OPERATOR = ethers.keccak256(ethers.toUtf8Bytes("OPERATOR_ROLE"));
    await propertyRegistry.grantRole(TRANSFER_AGENT, await ownershipTransfer.getAddress());
    await escrowPayment.grantRole(OPERATOR, await ownershipTransfer.getAddress());
  });

  it("mints property and completes purchase via escrow", async function () {
    const ADMIN = ethers.keccak256(ethers.toUtf8Bytes("ADMIN_ROLE"));
    await propertyRegistry.connect(admin).mintProperty(
      seller.address,
      "ipfs://metadata/1",
      "QmDocHash1",
      "SURVEY-123/2024"
    );

    const dealId = ethers.id("deal-1");
    const price = ethers.parseEther("1");

    await ownershipTransfer.connect(buyer).initiatePurchase(dealId, 1n, price);
    await ownershipTransfer.connect(buyer).depositPurchase(dealId, { value: price });
    await ownershipTransfer.connect(seller).confirmTransfer(dealId);

    expect(await propertyRegistry.ownerOf(1)).to.equal(buyer.address);
  });

  it("submits and verifies KYC", async function () {
    const aadhaarHash = ethers.id("aadhaar-simulated");
    const panHash = ethers.id("pan-simulated");
    await userVerification.connect(buyer).submitKyc(aadhaarHash, panHash);
    await userVerification.connect(admin).verifyKyc(buyer.address, "KYC-BACKEND-001");
    expect(await userVerification.isVerified(buyer.address)).to.be.true;
  });
});
