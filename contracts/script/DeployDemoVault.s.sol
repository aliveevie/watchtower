// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

interface IClientAgentVaultImpl {
    function initialize(address allowedToken, address owner) external;
}

/// @notice Deploys an ERC1967 proxy pointing at the canonical Kite
///         ClientAgentVaultImpl with the agent EOA as owner. Output address
///         is the "demo vault" Watchtower subscribes and later rewrites.
contract DeployDemoVault is Script {
    function run() external {
        address impl = vm.envAddress("CLIENT_AGENT_VAULT_IMPL");
        address token = vm.envAddress("SETTLEMENT_TOKEN");
        address owner = vm.envAddress("DEMO_VAULT_OWNER");

        vm.startBroadcast();
        bytes memory initCall = abi.encodeWithSelector(
            IClientAgentVaultImpl.initialize.selector,
            token,
            owner
        );
        ERC1967Proxy proxy = new ERC1967Proxy(impl, initCall);
        vm.stopBroadcast();

        console.log("DemoVault proxy:", address(proxy));
    }
}
