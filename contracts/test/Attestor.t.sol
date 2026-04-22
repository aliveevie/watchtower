// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {WatchtowerAttestor} from "../src/WatchtowerAttestor.sol";

contract AttestorTest is Test {
    WatchtowerAttestor att;
    address agent = address(0xA6E47);
    address attacker = address(0xBAD);
    address vault = address(0xCAFE);
    address provider = address(0xF00D);

    function setUp() public {
        att = new WatchtowerAttestor(agent);
    }

    function testConstructorSetsAgent() public view {
        assertEq(att.agent(), agent);
    }

    function testConstructorZeroReverts() public {
        vm.expectRevert(WatchtowerAttestor.ZeroAddress.selector);
        new WatchtowerAttestor(address(0));
    }

    function testRecordProbeOnlyAgent() public {
        vm.prank(attacker);
        vm.expectRevert(WatchtowerAttestor.NotAgent.selector);
        att.recordProbe(vault, "weather", 120, 200, 1000, true);
    }

    function testRecordProbeEmits() public {
        vm.prank(agent);
        vm.expectEmit(true, false, false, true);
        emit WatchtowerAttestor.ProbeExecuted(
            vault, "weather", 120, 200, 1000, true, uint64(block.timestamp)
        );
        att.recordProbe(vault, "weather", 120, 200, 1000, true);
    }

    function testRecordAnomaly() public {
        vm.prank(agent);
        vm.expectEmit(true, false, false, true);
        emit WatchtowerAttestor.AnomalyDetected(
            vault, "weather", WatchtowerAttestor.Severity.WARN, "latency spike", uint64(block.timestamp)
        );
        att.recordAnomaly(vault, "weather", WatchtowerAttestor.Severity.WARN, "latency spike");
    }

    function testRecordRuleChangeProposed() public {
        vm.prank(agent);
        vm.expectEmit(true, true, false, true);
        emit WatchtowerAttestor.RuleChangeProposed(
            vault, provider, 100 ether, 10 ether, "DEGRADED", uint64(block.timestamp)
        );
        att.recordRuleChangeProposed(vault, provider, 100 ether, 10 ether, "DEGRADED");
    }

    function testRecordRuleChangeExecuted() public {
        bytes32 opHash = keccak256("op");
        vm.prank(agent);
        vm.expectEmit(true, true, false, true);
        emit WatchtowerAttestor.RuleChangeExecuted(vault, opHash, provider, uint64(block.timestamp));
        att.recordRuleChangeExecuted(vault, opHash, provider);
    }

    function testTwoStepAgentTransfer() public {
        address newAgent = address(0xFACE);

        vm.prank(agent);
        att.transferAgent(newAgent);
        assertEq(att.pendingAgent(), newAgent);
        assertEq(att.agent(), agent); // not yet

        vm.prank(newAgent);
        att.acceptAgent();
        assertEq(att.agent(), newAgent);
        assertEq(att.pendingAgent(), address(0));
    }

    function testNonPendingCannotAccept() public {
        vm.prank(agent);
        att.transferAgent(address(0xFACE));

        vm.prank(attacker);
        vm.expectRevert(WatchtowerAttestor.NotPendingAgent.selector);
        att.acceptAgent();
    }

    function testTransferZeroReverts() public {
        vm.prank(agent);
        vm.expectRevert(WatchtowerAttestor.ZeroAddress.selector);
        att.transferAgent(address(0));
    }
}
