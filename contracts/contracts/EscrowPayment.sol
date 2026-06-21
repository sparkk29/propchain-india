// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {AccessControlUpgradeable} from "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import {ReentrancyGuardUpgradeable} from "./ReentrancyGuardUpgradeable.sol";
import {IEscrowPayment} from "./interfaces/IEscrowPayment.sol";

/**
 * @title EscrowPayment
 * @notice Holds purchase funds until ownership transfer is confirmed on-chain.
 */
contract EscrowPayment is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    ReentrancyGuardUpgradeable,
    IEscrowPayment
{
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    struct Escrow {
        address buyer;
        address seller;
        uint256 amount;
        uint256 deposited;
        EscrowStatus status;
    }

    mapping(bytes32 => Escrow) private _escrows;

    event EscrowCreated(bytes32 indexed dealId, address buyer, address seller, uint256 amount);
    event EscrowDeposited(bytes32 indexed dealId, address buyer, uint256 amount);
    event EscrowReleased(bytes32 indexed dealId, address seller, uint256 amount);
    event EscrowRefunded(bytes32 indexed dealId, address buyer, uint256 amount);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address admin) external initializer {
        __AccessControl_init();
        __ReentrancyGuard_init();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(OPERATOR_ROLE, admin);
    }

    function createEscrow(
        bytes32 dealId,
        address buyer,
        address seller,
        uint256 amount
    ) external onlyRole(OPERATOR_ROLE) {
        require(buyer != address(0) && seller != address(0), "Invalid parties");
        require(amount > 0, "Amount required");
        require(_escrows[dealId].status == EscrowStatus.None, "Deal exists");

        _escrows[dealId] = Escrow({
            buyer: buyer,
            seller: seller,
            amount: amount,
            deposited: 0,
            status: EscrowStatus.Active
        });

        emit EscrowCreated(dealId, buyer, seller, amount);
    }

    function deposit(bytes32 dealId) external payable nonReentrant {
        Escrow storage escrow = _escrows[dealId];
        require(escrow.status == EscrowStatus.Active, "Escrow not active");
        require(
            msg.sender == escrow.buyer || hasRole(OPERATOR_ROLE, msg.sender),
            "Only buyer or operator"
        );
        require(escrow.deposited + msg.value <= escrow.amount, "Overpayment");

        escrow.deposited += msg.value;
        emit EscrowDeposited(dealId, msg.sender, msg.value);
    }

    function release(bytes32 dealId) external onlyRole(OPERATOR_ROLE) nonReentrant {
        Escrow storage escrow = _escrows[dealId];
        require(escrow.status == EscrowStatus.Active, "Not active");
        require(escrow.deposited >= escrow.amount, "Insufficient deposit");

        escrow.status = EscrowStatus.Released;
        uint256 payout = escrow.deposited;

        (bool success, ) = escrow.seller.call{value: payout}("");
        require(success, "Transfer failed");

        emit EscrowReleased(dealId, escrow.seller, payout);
    }

    function refund(bytes32 dealId) external onlyRole(OPERATOR_ROLE) nonReentrant {
        Escrow storage escrow = _escrows[dealId];
        require(escrow.status == EscrowStatus.Active, "Not active");
        require(escrow.deposited > 0, "Nothing to refund");

        escrow.status = EscrowStatus.Refunded;
        uint256 refundAmount = escrow.deposited;
        escrow.deposited = 0;

        (bool success, ) = escrow.buyer.call{value: refundAmount}("");
        require(success, "Refund failed");

        emit EscrowRefunded(dealId, escrow.buyer, refundAmount);
    }

    function getEscrow(bytes32 dealId)
        external
        view
        returns (
            address buyer,
            address seller,
            uint256 amount,
            uint256 deposited,
            EscrowStatus status
        )
    {
        Escrow storage e = _escrows[dealId];
        return (e.buyer, e.seller, e.amount, e.deposited, e.status);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}
}
