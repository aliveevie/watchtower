// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {WatchtowerRegistry} from "../src/WatchtowerRegistry.sol";

contract RegistryTest is Test {
    WatchtowerRegistry reg;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address vault = address(0xCAFE);

    bytes32 STRICT;
    bytes32 MODERATE;
    bytes32 PERMISSIVE;

    function setUp() public {
        reg = new WatchtowerRegistry();
        STRICT = reg.POLICY_STRICT();
        MODERATE = reg.POLICY_MODERATE();
        PERMISSIVE = reg.POLICY_PERMISSIVE();
    }

    function testSubscribeEmitsEvent() public {
        vm.expectEmit(true, true, true, true);
        emit WatchtowerRegistry.Subscribed(vault, alice, MODERATE, uint64(block.timestamp));
        vm.prank(alice);
        reg.subscribe(vault, MODERATE);

        assertTrue(reg.isActive(vault));
        WatchtowerRegistry.Subscription memory s = reg.getSubscription(vault);
        assertEq(s.owner, alice);
        assertEq(s.policyId, MODERATE);
    }

    function testCannotSubscribeZero() public {
        vm.expectRevert(WatchtowerRegistry.ZeroVault.selector);
        reg.subscribe(address(0), STRICT);
    }

    function testCannotDoubleSubscribe() public {
        vm.prank(alice);
        reg.subscribe(vault, STRICT);

        vm.prank(alice);
        vm.expectRevert(WatchtowerRegistry.AlreadySubscribed.selector);
        reg.subscribe(vault, MODERATE);
    }

    function testUnsubscribeByOwner() public {
        vm.prank(alice);
        reg.subscribe(vault, STRICT);

        vm.prank(alice);
        reg.unsubscribe(vault);
        assertFalse(reg.isActive(vault));
    }

    function testUnsubscribeByNonOwnerReverts() public {
        vm.prank(alice);
        reg.subscribe(vault, STRICT);

        vm.prank(bob);
        vm.expectRevert(WatchtowerRegistry.NotVaultOwner.selector);
        reg.unsubscribe(vault);
    }

    function testUnsubscribeUnsubscribedReverts() public {
        vm.prank(alice);
        vm.expectRevert(WatchtowerRegistry.NotSubscribed.selector);
        reg.unsubscribe(vault);
    }

    function testChangePolicy() public {
        vm.prank(alice);
        reg.subscribe(vault, STRICT);

        vm.prank(alice);
        reg.changePolicy(vault, PERMISSIVE);

        WatchtowerRegistry.Subscription memory s = reg.getSubscription(vault);
        assertEq(s.policyId, PERMISSIVE);
    }

    function testChangePolicyByNonOwnerReverts() public {
        vm.prank(alice);
        reg.subscribe(vault, STRICT);

        vm.prank(bob);
        vm.expectRevert(WatchtowerRegistry.NotVaultOwner.selector);
        reg.changePolicy(vault, PERMISSIVE);
    }
}
