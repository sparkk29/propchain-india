// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {AccessControlUpgradeable} from "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";

/**
 * @title UserVerification
 * @notice KYC mapping (Aadhaar/PAN hashes only — never store PII on-chain).
 *         Simulated verification; production integrates with UIDAI/NSDL APIs off-chain.
 */
contract UserVerification is Initializable, UUPSUpgradeable, AccessControlUpgradeable {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant BUYER_ROLE = keccak256("BUYER_ROLE");
    bytes32 public constant SELLER_ROLE = keccak256("SELLER_ROLE");
    bytes32 public constant TENANT_ROLE = keccak256("TENANT_ROLE");

    enum KycStatus { None, Pending, Verified, Rejected }

    struct KycRecord {
        bytes32 aadhaarHash;
        bytes32 panHash;
        KycStatus status;
        uint256 verifiedAt;
        string offChainRef; // Backend verification ID
    }

    mapping(address => KycRecord) public kycRecords;

    event KycSubmitted(address indexed user, bytes32 aadhaarHash, bytes32 panHash);
    event KycVerified(address indexed user, string offChainRef);
    event KycRejected(address indexed user, string reason);
    event RoleGrantedToUser(address indexed user, bytes32 role);
    event GovernmentApiIntegrationRequested(address indexed user, string apiPlaceholder);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address admin) external initializer {
        __AccessControl_init();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
    }

    function submitKyc(bytes32 aadhaarHash, bytes32 panHash) external {
        require(aadhaarHash != bytes32(0) && panHash != bytes32(0), "Invalid hashes");
        require(kycRecords[msg.sender].status == KycStatus.None || kycRecords[msg.sender].status == KycStatus.Rejected, "Already submitted");

        kycRecords[msg.sender] = KycRecord({
            aadhaarHash: aadhaarHash,
            panHash: panHash,
            status: KycStatus.Pending,
            verifiedAt: 0,
            offChainRef: ""
        });

        emit KycSubmitted(msg.sender, aadhaarHash, panHash);
        emit GovernmentApiIntegrationRequested(msg.sender, "UIDAI_VERIFY_PLACEHOLDER");
    }

    function verifyKyc(address user, string calldata offChainRef) external onlyRole(ADMIN_ROLE) {
        KycRecord storage record = kycRecords[user];
        require(record.status == KycStatus.Pending, "Not pending");

        record.status = KycStatus.Verified;
        record.verifiedAt = block.timestamp;
        record.offChainRef = offChainRef;

        emit KycVerified(user, offChainRef);
    }

    function rejectKyc(address user, string calldata reason) external onlyRole(ADMIN_ROLE) {
        kycRecords[user].status = KycStatus.Rejected;
        emit KycRejected(user, reason);
    }

    function assignUserRole(address user, bytes32 role) external onlyRole(ADMIN_ROLE) {
        require(
            role == BUYER_ROLE || role == SELLER_ROLE || role == TENANT_ROLE || role == ADMIN_ROLE,
            "Invalid role"
        );
        _grantRole(role, user);
        emit RoleGrantedToUser(user, role);
    }

    function isVerified(address user) external view returns (bool) {
        return kycRecords[user].status == KycStatus.Verified;
    }

    function hasUserRole(address user, bytes32 role) external view returns (bool) {
        return hasRole(role, user);
    }

    function getKycRecord(address user)
        external
        view
        returns (bytes32 aadhaarHash, bytes32 panHash, KycStatus status, uint256 verifiedAt)
    {
        KycRecord storage r = kycRecords[user];
        return (r.aadhaarHash, r.panHash, r.status, r.verifiedAt);
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}
}
