// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IEscrowPayment {
    enum EscrowStatus { None, Active, Released, Refunded, Cancelled }

    function createEscrow(
        bytes32 dealId,
        address buyer,
        address seller,
        uint256 amount
    ) external;

    function deposit(bytes32 dealId) external payable;
    function release(bytes32 dealId) external;
    function refund(bytes32 dealId) external;
    function getEscrow(bytes32 dealId) external view returns (
        address buyer,
        address seller,
        uint256 amount,
        uint256 deposited,
        EscrowStatus status
    );
}
