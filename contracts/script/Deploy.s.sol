// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {WatchtowerRegistry} from "../src/WatchtowerRegistry.sol";
import {WatchtowerAttestor} from "../src/WatchtowerAttestor.sol";

/// @notice Deploys Registry + Attestor to Kite testnet.
///
/// Usage:
///   forge script script/Deploy.s.sol \
///     --rpc-url $KITE_RPC_URL \
///     --private-key $WATCHTOWER_EOA_PRIVATE_KEY \
///     --broadcast
contract Deploy is Script {
    function run() external {
        uint256 pk = vm.envUint("WATCHTOWER_EOA_PRIVATE_KEY");
        address agent = vm.addr(pk);

        console2.log("Deployer / agent:", agent);

        vm.startBroadcast(pk);
        WatchtowerRegistry registry = new WatchtowerRegistry();
        WatchtowerAttestor attestor = new WatchtowerAttestor(agent);
        vm.stopBroadcast();

        console2.log("WATCHTOWER_REGISTRY=", address(registry));
        console2.log("WATCHTOWER_ATTESTOR=", address(attestor));
    }
}
