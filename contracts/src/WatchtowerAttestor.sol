// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title WatchtowerAttestor
/// @notice Emits the cryptographically attributable event trail Goldsky
///         indexes — probes, anomalies, and rule changes. Only the Watchtower
///         agent's AA wallet can write. Ownership is two-step transferable to
///         allow agent-key rotation without replaying history.
contract WatchtowerAttestor {
    enum Severity {
        OK,
        WARN,
        DEGRADED,
        FROZEN
    }

    address public agent;
    address public pendingAgent;

    event ProbeExecuted(
        address indexed vault,
        string service,
        uint256 latencyMs,
        uint16 httpStatus,
        uint256 costWei,
        bool schemaValid,
        uint64 timestamp
    );

    event AnomalyDetected(
        address indexed vault, string service, Severity severity, string reason, uint64 timestamp
    );

    event RuleChangeProposed(
        address indexed vault,
        address indexed targetProvider,
        uint256 oldBudget,
        uint256 newBudget,
        string reason,
        uint64 timestamp
    );

    event RuleChangeExecuted(
        address indexed vault, bytes32 indexed userOpHash, address targetProvider, uint64 timestamp
    );

    event AgentTransferStarted(address indexed currentAgent, address indexed pendingAgent);
    event AgentTransferred(address indexed previousAgent, address indexed newAgent);

    error NotAgent();
    error NotPendingAgent();
    error ZeroAddress();

    modifier onlyAgent() {
        if (msg.sender != agent) revert NotAgent();
        _;
    }

    constructor(address initialAgent) {
        if (initialAgent == address(0)) revert ZeroAddress();
        agent = initialAgent;
        emit AgentTransferred(address(0), initialAgent);
    }

    function recordProbe(
        address vault,
        string calldata service,
        uint256 latencyMs,
        uint16 httpStatus,
        uint256 costWei,
        bool schemaValid
    ) external onlyAgent {
        emit ProbeExecuted(vault, service, latencyMs, httpStatus, costWei, schemaValid, uint64(block.timestamp));
    }

    function recordAnomaly(address vault, string calldata service, Severity severity, string calldata reason)
        external
        onlyAgent
    {
        emit AnomalyDetected(vault, service, severity, reason, uint64(block.timestamp));
    }

    function recordRuleChangeProposed(
        address vault,
        address targetProvider,
        uint256 oldBudget,
        uint256 newBudget,
        string calldata reason
    ) external onlyAgent {
        emit RuleChangeProposed(vault, targetProvider, oldBudget, newBudget, reason, uint64(block.timestamp));
    }

    function recordRuleChangeExecuted(address vault, bytes32 userOpHash, address targetProvider)
        external
        onlyAgent
    {
        emit RuleChangeExecuted(vault, userOpHash, targetProvider, uint64(block.timestamp));
    }

    function transferAgent(address newAgent) external onlyAgent {
        if (newAgent == address(0)) revert ZeroAddress();
        pendingAgent = newAgent;
        emit AgentTransferStarted(agent, newAgent);
    }

    function acceptAgent() external {
        if (msg.sender != pendingAgent) revert NotPendingAgent();
        address prev = agent;
        agent = pendingAgent;
        pendingAgent = address(0);
        emit AgentTransferred(prev, agent);
    }
}
