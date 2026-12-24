// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Currency.sol";

/// The tests' Currency, on its own, with a clock they move forward: policies
/// apply once a day, and a test cannot wait days. Its deployer is its
/// community and its membership, and opens the accounts.
contract TestCurrency is Currency {
    uint64 private skipped;

    constructor(uint256 initialBalance_) Currency(initialBalance_, true, msg.sender) {}

    function skipDays(uint64 days_) external {
        skipped += days_;
    }

    function currentTick() public view override returns (uint64) {
        return super.currentTick() + skipped;
    }
}
