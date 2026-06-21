// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {AccessControlUpgradeable} from "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import {ReentrancyGuardUpgradeable} from "./ReentrancyGuardUpgradeable.sol";
import {IPropertyRegistry} from "./interfaces/IPropertyRegistry.sol";
import {IEscrowPayment} from "./interfaces/IEscrowPayment.sol";

/**
 * @title OwnershipTransfer
 * @notice Buy/sell flow: buyer initiates → escrow deposit → seller confirms → registry update → funds released.
 * @dev Represents intent on parallel trust layer; legal transfer requires off-chain registration.
 */
contract OwnershipTransfer is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    ReentrancyGuardUpgradeable
{
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    enum DealStatus { None, Initiated, Deposited, Completed, Cancelled }

    struct Deal {
        uint256 propertyId;
        address buyer;
        address seller;
        uint256 price;
        DealStatus status;
        bytes32 escrowId;
    }

    IPropertyRegistry public propertyRegistry;
    IEscrowPayment public escrowPayment;

    mapping(bytes32 => Deal) public deals;

    event PurchaseInitiated(bytes32 indexed dealId, uint256 propertyId, address buyer, address seller, uint256 price);
    event PurchaseDeposited(bytes32 indexed dealId);
    event PurchaseCompleted(bytes32 indexed dealId, uint256 propertyId, address newOwner);
    event PurchaseCancelled(bytes32 indexed dealId);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(
        address admin,
        address registry_,
        address escrow_
    ) external initializer {
        __AccessControl_init();
        __ReentrancyGuard_init();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);

        propertyRegistry = IPropertyRegistry(registry_);
        escrowPayment = IEscrowPayment(escrow_);
    }

    function setContracts(address registry_, address escrow_) external onlyRole(DEFAULT_ADMIN_ROLE) {
        propertyRegistry = IPropertyRegistry(registry_);
        escrowPayment = IEscrowPayment(escrow_);
    }

    function initiatePurchase(
        bytes32 dealId,
        uint256 propertyId,
        uint256 price
    ) external nonReentrant {
        require(deals[dealId].status == DealStatus.None, "Deal exists");
        require(propertyRegistry.propertyExists(propertyId), "Unknown property");

        address seller = propertyRegistry.ownerOf(propertyId);
        require(msg.sender != seller, "Cannot buy own property");
        require(price > 0, "Invalid price");

        deals[dealId] = Deal({
            propertyId: propertyId,
            buyer: msg.sender,
            seller: seller,
            price: price,
            status: DealStatus.Initiated,
            escrowId: dealId
        });

        escrowPayment.createEscrow(dealId, msg.sender, seller, price);

        emit PurchaseInitiated(dealId, propertyId, msg.sender, seller, price);
    }

    function depositPurchase(bytes32 dealId) external payable nonReentrant {
        Deal storage deal = deals[dealId];
        require(deal.status == DealStatus.Initiated, "Invalid status");
        require(msg.sender == deal.buyer, "Only buyer");

        escrowPayment.deposit{value: msg.value}(dealId);

        (, , uint256 amount, uint256 deposited, ) = escrowPayment.getEscrow(dealId);
        if (deposited >= amount) {
            deal.status = DealStatus.Deposited;
            emit PurchaseDeposited(dealId);
        }
    }

    function confirmTransfer(bytes32 dealId) external nonReentrant {
        Deal storage deal = deals[dealId];
        require(deal.status == DealStatus.Deposited, "Awaiting deposit");
        require(msg.sender == deal.seller, "Only seller");

        propertyRegistry.transferProperty(deal.propertyId, deal.buyer);
        escrowPayment.release(dealId);

        deal.status = DealStatus.Completed;
        emit PurchaseCompleted(dealId, deal.propertyId, deal.buyer);
    }

    function cancelPurchase(bytes32 dealId) external nonReentrant {
        Deal storage deal = deals[dealId];
        require(
            deal.status == DealStatus.Initiated || deal.status == DealStatus.Deposited,
            "Cannot cancel"
        );
        require(msg.sender == deal.buyer || msg.sender == deal.seller || hasRole(ADMIN_ROLE, msg.sender), "Unauthorized");

        (, , , uint256 deposited, IEscrowPayment.EscrowStatus escrowStatus) = escrowPayment.getEscrow(dealId);
        if (deposited > 0 && escrowStatus == IEscrowPayment.EscrowStatus.Active) {
            escrowPayment.refund(dealId);
        }

        deal.status = DealStatus.Cancelled;
        emit PurchaseCancelled(dealId);
    }

    function getDeal(bytes32 dealId)
        external
        view
        returns (
            uint256 propertyId,
            address buyer,
            address seller,
            uint256 price,
            DealStatus status
        )
    {
        Deal storage d = deals[dealId];
        return (d.propertyId, d.buyer, d.seller, d.price, d.status);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}
}
