// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title WatchtowerRegistry
/// @notice Tracks which ClientAgentVaults have opted in to Watchtower's
///         autonomous policy enforcement and which policy template they chose.
///         Holds no funds. Has no admin keys. Pure registry.
contract WatchtowerRegistry {
    struct Subscription {
        address vault;
        address owner;
        bytes32 policyId;
        uint64 subscribedAt;
        bool active;
    }

    /// @dev Canonical policy ids. Agents are free to invent more — these are
    ///      the three the Watchtower demo ships with.
    bytes32 public constant POLICY_STRICT = keccak256("strict");
    bytes32 public constant POLICY_MODERATE = keccak256("moderate");
    bytes32 public constant POLICY_PERMISSIVE = keccak256("permissive");

    mapping(address vault => Subscription) private _subs;

    event Subscribed(address indexed vault, address indexed owner, bytes32 indexed policyId, uint64 timestamp);
    event Unsubscribed(address indexed vault, address indexed owner, uint64 timestamp);
    event PolicyChanged(address indexed vault, bytes32 indexed oldPolicyId, bytes32 indexed newPolicyId);

    error NotVaultOwner();
    error AlreadySubscribed();
    error NotSubscribed();
    error ZeroVault();

    /// @notice Register a vault for Watchtower monitoring.
    /// @dev    Caller declares themselves as the vault owner. This is a soft
    ///         claim — the AA SDK's `configureSpendingRules` is still what
    ///         gates rule mutation. The registry only advertises subscriptions.
    function subscribe(address vault, bytes32 policyId) external {
        if (vault == address(0)) revert ZeroVault();
        if (_subs[vault].active) revert AlreadySubscribed();

        _subs[vault] = Subscription({
            vault: vault,
            owner: msg.sender,
            policyId: policyId,
            subscribedAt: uint64(block.timestamp),
            active: true
        });

        emit Subscribed(vault, msg.sender, policyId, uint64(block.timestamp));
    }

    function unsubscribe(address vault) external {
        Subscription storage s = _subs[vault];
        if (!s.active) revert NotSubscribed();
        if (s.owner != msg.sender) revert NotVaultOwner();

        s.active = false;
        emit Unsubscribed(vault, msg.sender, uint64(block.timestamp));
    }

    function changePolicy(address vault, bytes32 newPolicyId) external {
        Subscription storage s = _subs[vault];
        if (!s.active) revert NotSubscribed();
        if (s.owner != msg.sender) revert NotVaultOwner();

        bytes32 old = s.policyId;
        s.policyId = newPolicyId;
        emit PolicyChanged(vault, old, newPolicyId);
    }

    function getSubscription(address vault) external view returns (Subscription memory) {
        return _subs[vault];
    }

    function isActive(address vault) external view returns (bool) {
        return _subs[vault].active;
    }
}
