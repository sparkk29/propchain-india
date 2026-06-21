// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {AccessControlUpgradeable} from "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import {ReentrancyGuardUpgradeable} from "./ReentrancyGuardUpgradeable.sol";
import {IPropertyRegistry} from "./interfaces/IPropertyRegistry.sol";

/**
 * @title RentalAgreement
 * @notice Rental contracts with tenant signature and rent payments.
 *         Monthly auto-trigger simulated off-chain via cron calling recordRentPayment.
 */
contract RentalAgreement is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    ReentrancyGuardUpgradeable
{
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    enum AgreementStatus { Draft, Active, Terminated, Expired }

    struct Agreement {
        uint256 propertyId;
        address owner;
        address tenant;
        uint256 monthlyRent;
        uint256 startDate;
        uint256 endDate;
        uint256 lastPaidPeriod;
        string documentHash;
        AgreementStatus status;
        bool tenantSigned;
    }

    IPropertyRegistry public propertyRegistry;
    mapping(bytes32 => Agreement) public agreements;
    uint256 public constant PERIOD_SECONDS = 30 days;

    event AgreementCreated(bytes32 indexed agreementId, uint256 propertyId, address tenant, uint256 rent);
    event TenantSigned(bytes32 indexed agreementId, address tenant);
    event RentPaid(bytes32 indexed agreementId, uint256 period, uint256 amount, address payer);
    event AgreementTerminated(bytes32 indexed agreementId);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address admin, address registry_) external initializer {
        __AccessControl_init();
        __ReentrancyGuard_init();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
        propertyRegistry = IPropertyRegistry(registry_);
    }

    function createAgreement(
        bytes32 agreementId,
        uint256 propertyId,
        address tenant,
        uint256 monthlyRent,
        uint256 durationMonths,
        string calldata documentHash
    ) external nonReentrant {
        require(agreements[agreementId].status == AgreementStatus.Draft || agreements[agreementId].owner == address(0), "Exists");
        require(propertyRegistry.propertyExists(propertyId), "Unknown property");

        address owner = propertyRegistry.ownerOf(propertyId);
        require(msg.sender == owner, "Only owner");
        require(tenant != address(0) && tenant != owner, "Invalid tenant");
        require(monthlyRent > 0 && durationMonths > 0, "Invalid terms");

        uint256 start = block.timestamp;
        agreements[agreementId] = Agreement({
            propertyId: propertyId,
            owner: owner,
            tenant: tenant,
            monthlyRent: monthlyRent,
            startDate: start,
            endDate: start + (durationMonths * PERIOD_SECONDS),
            lastPaidPeriod: 0,
            documentHash: documentHash,
            status: AgreementStatus.Draft,
            tenantSigned: false
        });

        emit AgreementCreated(agreementId, propertyId, tenant, monthlyRent);
    }

    function signAgreement(bytes32 agreementId) external {
        Agreement storage a = agreements[agreementId];
        require(a.owner != address(0), "Not found");
        require(msg.sender == a.tenant, "Only tenant");
        require(!a.tenantSigned, "Already signed");

        a.tenantSigned = true;
        a.status = AgreementStatus.Active;
        emit TenantSigned(agreementId, msg.sender);
    }

    function payRent(bytes32 agreementId) external payable nonReentrant {
        Agreement storage a = agreements[agreementId];
        require(a.status == AgreementStatus.Active, "Not active");
        require(a.tenantSigned, "Not signed");
        require(block.timestamp <= a.endDate, "Expired");
        require(msg.sender == a.tenant, "Only tenant");

        uint256 currentPeriod = _currentPeriod(a.startDate);
        require(currentPeriod > a.lastPaidPeriod, "Already paid this period");
        require(msg.value >= a.monthlyRent, "Insufficient rent");

        a.lastPaidPeriod = currentPeriod;

        (bool success, ) = a.owner.call{value: msg.value}("");
        require(success, "Rent transfer failed");

        emit RentPaid(agreementId, currentPeriod, msg.value, msg.sender);
    }

    /// @notice Callable by cron/backend to check due rent (emits no payment; use payRent on-chain)
    function isRentDue(bytes32 agreementId) external view returns (bool) {
        Agreement storage a = agreements[agreementId];
        if (a.status != AgreementStatus.Active || !a.tenantSigned) return false;
        if (block.timestamp > a.endDate) return false;
        return _currentPeriod(a.startDate) > a.lastPaidPeriod;
    }

    function terminateAgreement(bytes32 agreementId) external {
        Agreement storage a = agreements[agreementId];
        require(a.status == AgreementStatus.Active, "Not active");
        require(
            msg.sender == a.owner || msg.sender == a.tenant || hasRole(ADMIN_ROLE, msg.sender),
            "Unauthorized"
        );

        a.status = AgreementStatus.Terminated;
        emit AgreementTerminated(agreementId);
    }

    function getAgreement(bytes32 agreementId)
        external
        view
        returns (
            uint256 propertyId,
            address owner,
            address tenant,
            uint256 monthlyRent,
            AgreementStatus status,
            bool tenantSigned,
            uint256 lastPaidPeriod
        )
    {
        Agreement storage a = agreements[agreementId];
        return (a.propertyId, a.owner, a.tenant, a.monthlyRent, a.status, a.tenantSigned, a.lastPaidPeriod);
    }

    function _currentPeriod(uint256 startDate) internal view returns (uint256) {
        if (block.timestamp < startDate) return 0;
        return ((block.timestamp - startDate) / PERIOD_SECONDS) + 1;
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}
}
