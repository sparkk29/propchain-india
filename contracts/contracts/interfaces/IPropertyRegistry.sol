// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IPropertyRegistry {
    function ownerOf(uint256 propertyId) external view returns (address);
    function transferProperty(uint256 propertyId, address newOwner) external;
    function propertyExists(uint256 propertyId) external view returns (bool);
}
