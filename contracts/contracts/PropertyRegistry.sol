// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {AccessControlUpgradeable} from "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import {ReentrancyGuardUpgradeable} from "./ReentrancyGuardUpgradeable.sol";

/**
 * @title PropertyRegistry
 * @notice On-chain parallel trust layer for property assets — NOT legal title.
 *         Off-chain deeds and government registry remain authoritative.
 */
contract PropertyRegistry is
    Initializable,
    UUPSUpgradeable,
    AccessControlUpgradeable,
    ReentrancyGuardUpgradeable
{
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant TRANSFER_AGENT_ROLE = keccak256("TRANSFER_AGENT_ROLE");

    struct Property {
        address owner;
        string metadataURI;      // IPFS URI for location, size, etc.
        string documentHash;   // IPFS CID of legal documents
        string legalReference; // Off-chain deed / survey number placeholder
        uint256 mintedAt;
        bool exists;
    }

    uint256 private _nextPropertyId;
    mapping(uint256 => Property) private _properties;
    mapping(address => uint256[]) private _ownedProperties;

    event PropertyMinted(
        uint256 indexed propertyId,
        address indexed owner,
        string metadataURI,
        string documentHash,
        string legalReference
    );
    event PropertyTransferred(
        uint256 indexed propertyId,
        address indexed from,
        address indexed to
    );
    event DocumentHashUpdated(uint256 indexed propertyId, string documentHash);
    event LegalReferenceUpdated(uint256 indexed propertyId, string legalReference);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address admin) external initializer {
        __AccessControl_init();
        __ReentrancyGuard_init();

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
        _nextPropertyId = 1;
    }

    function mintProperty(
        address to,
        string calldata metadataURI,
        string calldata documentHash,
        string calldata legalReference
    ) external onlyRole(ADMIN_ROLE) nonReentrant returns (uint256 propertyId) {
        require(to != address(0), "Invalid owner");
        require(bytes(metadataURI).length > 0, "Metadata required");

        propertyId = _nextPropertyId++;
        _properties[propertyId] = Property({
            owner: to,
            metadataURI: metadataURI,
            documentHash: documentHash,
            legalReference: legalReference,
            mintedAt: block.timestamp,
            exists: true
        });
        _ownedProperties[to].push(propertyId);

        emit PropertyMinted(propertyId, to, metadataURI, documentHash, legalReference);
    }

    function transferProperty(uint256 propertyId, address newOwner)
        external
        onlyRole(TRANSFER_AGENT_ROLE)
        nonReentrant
    {
        Property storage prop = _properties[propertyId];
        require(prop.exists, "Property does not exist");
        require(newOwner != address(0), "Invalid new owner");

        address previousOwner = prop.owner;
        prop.owner = newOwner;
        _ownedProperties[newOwner].push(propertyId);

        emit PropertyTransferred(propertyId, previousOwner, newOwner);
    }

    function updateDocumentHash(uint256 propertyId, string calldata documentHash)
        external
        onlyRole(ADMIN_ROLE)
    {
        require(_properties[propertyId].exists, "Property does not exist");
        _properties[propertyId].documentHash = documentHash;
        emit DocumentHashUpdated(propertyId, documentHash);
    }

    function updateLegalReference(uint256 propertyId, string calldata legalReference)
        external
        onlyRole(ADMIN_ROLE)
    {
        require(_properties[propertyId].exists, "Property does not exist");
        _properties[propertyId].legalReference = legalReference;
        emit LegalReferenceUpdated(propertyId, legalReference);
    }

    function ownerOf(uint256 propertyId) external view returns (address) {
        require(_properties[propertyId].exists, "Property does not exist");
        return _properties[propertyId].owner;
    }

    function propertyExists(uint256 propertyId) external view returns (bool) {
        return _properties[propertyId].exists;
    }

    function getProperty(uint256 propertyId)
        external
        view
        returns (
            address owner,
            string memory metadataURI,
            string memory documentHash,
            string memory legalReference,
            uint256 mintedAt
        )
    {
        Property storage prop = _properties[propertyId];
        require(prop.exists, "Property does not exist");
        return (prop.owner, prop.metadataURI, prop.documentHash, prop.legalReference, prop.mintedAt);
    }

    function getOwnedProperties(address account) external view returns (uint256[] memory) {
        return _ownedProperties[account];
    }

    function nextPropertyId() external view returns (uint256) {
        return _nextPropertyId;
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}
}
