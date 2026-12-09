// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @notice Anything that can turn USDC into a stock and back at a fair price. On testnet: StockMarket.
///         On mainnet: an Aerodrome adapter checked against the Chainlink NAV feed.
interface IMarket {
    function buy(address stock, uint256 usdcIn, uint256 minShares, address to) external returns (uint256);
    function sell(address stock, uint256 shares, uint256 minUsdc, address to) external returns (uint256);
    function value(address stock, uint256 shares) external view returns (uint256);
    function listed(address stock) external view returns (bool);
}

/// @title StackVault — one curator's public portfolio of tokenized stocks.
/// @notice Rules that make the track record and the incentives honest:
///   1. Skin in the game. The curator seeds the portfolio with their own money and it is locked.
///      If the curator later pulls out more than half of that stake, the vault closes to new money
///      and every investor sees "curator exited" on-chain.
///   2. Paid only on profit. The curator earns a share of each investor's gain above that investor's
///      own high-water mark, and only when the investor takes money out. Flat or losing year: zero fee.
///   3. No surprise trades. A change of stocks or weights is announced and only runs after a delay,
///      so investors can leave first.
///   4. Investors can always withdraw. No one, including Stack, can block a withdrawal.
contract StackVault {
    uint256 private constant BPS = 10_000;
    uint256 private constant SHARE_UNIT = 1e18;

    StackFactory public immutable factory;
    IERC20 public immutable usdc;
    IMarket public immutable market;
    address public immutable curator;
    uint16 public immutable perfFeeBps;

    string public name;
    string public thesis;
    uint64 public immutable createdAt;
    uint64 public curatorLockedUntil;
    bool public curatorExited;

    address[] internal _stocks;
    uint16[] internal _weights;

    uint256 public totalShares;
    mapping(address => uint256) public sharesOf;
    mapping(address => uint256) public highWaterMark; // USDC (6 dp) per 1e18 shares
    uint256 public curatorSeedShares;
    uint256 public investorCount;
    uint256 public feesEarned; // curator's lifetime performance fees, USDC

    struct Pending {
        address[] stocks;
        uint16[] weights;
        uint64 eta;
    }

    Pending internal _pending;

    struct Checkpoint {
        uint64 time;
        uint192 navPerShare;
    }

    Checkpoint[] internal _history;

    bool private _locked;

    event Deposited(address indexed investor, uint256 usdcIn, uint256 shares, uint256 navPerShare);
    event Withdrawn(address indexed investor, uint256 shares, uint256 usdcOut, uint256 fee, uint256 navPerShare);
    event RebalanceQueued(address[] stocks, uint16[] weights, uint64 eta);
    event RebalanceCancelled();
    event Rebalanced(address[] stocks, uint16[] weights, uint256 navPerShare);
    event CuratorExited(uint256 remainingShares, uint256 seedShares);
    event Checkpointed(uint64 time, uint256 navPerShare);

    modifier nonReentrant() {
        require(!_locked, "reentrant");
        _locked = true;
        _;
        _locked = false;
    }

    modifier onlyCurator() {
        require(msg.sender == curator, "only curator");
        _;
    }

    constructor(
        address curator_,
        string memory name_,
        string memory thesis_,
        address[] memory stocks_,
        uint16[] memory weights_,
        uint16 perfFeeBps_,
        uint64 lockSeconds
    ) {
        factory = StackFactory(msg.sender);
        usdc = factory.usdc();
        market = factory.market();
        curator = curator_;
        name = name_;
        thesis = thesis_;
        perfFeeBps = perfFeeBps_;
        createdAt = uint64(block.timestamp);
        curatorLockedUntil = uint64(block.timestamp) + lockSeconds;
        _checkMix(stocks_, weights_);
        _stocks = stocks_;
        _weights = weights_;
    }

    // ───────────────────────────── views ─────────────────────────────

    function stocks() external view returns (address[] memory, uint16[] memory) {
        return (_stocks, _weights);
    }

    function pendingRebalance() external view returns (address[] memory, uint16[] memory, uint64) {
        return (_pending.stocks, _pending.weights, _pending.eta);
    }

    function history() external view returns (Checkpoint[] memory) {
        return _history;
    }

    /// @notice Everything the vault owns, in USDC at current prices.
    function totalValue() public view returns (uint256 v) {
        for (uint256 i; i < _stocks.length; i++) {
            v += market.value(_stocks[i], IERC20(_stocks[i]).balanceOf(address(this)));
        }
        v += usdc.balanceOf(address(this));
    }

    function navPerShare() public view returns (uint256) {
        if (totalShares == 0) return 1e6; // $1.00 per share at launch
        return (totalValue() * SHARE_UNIT) / totalShares;
    }

    function valueOf(address who) external view returns (uint256) {
        if (totalShares == 0) return 0;
        return (totalValue() * sharesOf[who]) / totalShares;
    }

    function holdings() external view returns (address[] memory s, uint256[] memory bal, uint256[] memory usd) {
        s = _stocks;
        bal = new uint256[](s.length);
        usd = new uint256[](s.length);
        for (uint256 i; i < s.length; i++) {
            bal[i] = IERC20(s[i]).balanceOf(address(this));
            usd[i] = market.value(s[i], bal[i]);
        }
    }

    // ─────────────────────────── investing ───────────────────────────

    /// @dev Called once by the factory with the curator's seed money.
    function seed(uint256 amount) external {
        require(msg.sender == address(factory) && totalShares == 0, "seed");
        uint256 shares = _buyIn(curator, amount);
        curatorSeedShares = shares;
    }

    /// @notice Invest USDC. One deposit buys every stock in the portfolio at its target weight.
    function deposit(uint256 amount, uint256 minShares) external nonReentrant returns (uint256 shares) {
        require(!curatorExited, "closed: curator exited");
        require(amount >= 1e6, "min 1 USDC");
        require(usdc.transferFrom(msg.sender, address(this), amount), "transfer");
        shares = _buyIn(msg.sender, amount);
        require(shares >= minShares, "slippage");
    }

    function _buyIn(address who, uint256 amount) internal returns (uint256 shares) {
        uint256 before = totalValue() - amount; // USDC already sits in the vault
        uint256 spent;
        for (uint256 i; i < _stocks.length; i++) {
            uint256 part = i == _stocks.length - 1 ? amount - spent : (amount * _weights[i]) / BPS;
            spent += part;
            usdc.approve(address(market), part);
            market.buy(_stocks[i], part, 0, address(this));
        }
        uint256 added = totalValue() - before;
        shares = totalShares == 0 ? added * 1e12 : (added * totalShares) / before;
        require(shares > 0, "zero shares");

        uint256 nav = ((before + added) * SHARE_UNIT) / (totalShares + shares);
        uint256 old = sharesOf[who];
        if (old == 0) investorCount++;
        // Blend the investor's high-water mark with the price they just paid.
        highWaterMark[who] = (highWaterMark[who] * old + nav * shares) / (old + shares);
        sharesOf[who] = old + shares;
        totalShares += shares;

        _checkpoint(nav);
        emit Deposited(who, amount, shares, nav);
        factory.record(who, 0, amount, shares, 0, nav);
    }

    /// @notice Withdraw any time. Sells your slice of every stock and sends you USDC.
    ///         If you made money above your high-water mark, the curator's fee comes out of that profit only.
    function withdraw(uint256 shares, uint256 minUsdc) external nonReentrant returns (uint256 out) {
        address who = msg.sender;
        require(shares > 0 && shares <= sharesOf[who], "shares");
        if (who == curator) require(block.timestamp >= curatorLockedUntil, "curator stake locked");

        uint256 gross = (usdc.balanceOf(address(this)) * shares) / totalShares;
        for (uint256 i; i < _stocks.length; i++) {
            uint256 bal = IERC20(_stocks[i]).balanceOf(address(this));
            uint256 amt = (bal * shares) / totalShares;
            if (amt > 0) gross += market.sell(_stocks[i], amt, 0, address(this));
        }
        uint256 nav = (gross * SHARE_UNIT) / shares;

        uint256 fee;
        uint256 hwm = highWaterMark[who];
        if (who != curator && nav > hwm) {
            uint256 gain = ((nav - hwm) * shares) / SHARE_UNIT;
            fee = (gain * perfFeeBps) / BPS;
        }

        sharesOf[who] -= shares;
        totalShares -= shares;
        if (sharesOf[who] == 0) {
            investorCount--;
            highWaterMark[who] = 0;
        }

        out = gross - fee;
        require(out >= minUsdc, "slippage");
        if (fee > 0) {
            uint256 toStack = (fee * factory.protocolShareBps()) / BPS;
            feesEarned += fee - toStack;
            require(usdc.transfer(factory.treasury(), toStack), "fee");
            require(usdc.transfer(curator, fee - toStack), "fee");
        }
        require(usdc.transfer(who, out), "transfer");

        if (who == curator && !curatorExited && sharesOf[curator] * 2 < curatorSeedShares) {
            curatorExited = true;
            emit CuratorExited(sharesOf[curator], curatorSeedShares);
        }

        if (totalShares > 0) _checkpoint(navPerShare());
        emit Withdrawn(who, shares, out, fee, nav);
        factory.record(who, 1, out, shares, fee, nav);
    }

    // ─────────────────────────── curator ───────────────────────────

    /// @notice Announce a new mix. It can only run after the factory's notice period.
    function queueRebalance(address[] calldata s, uint16[] calldata w) external onlyCurator {
        require(!curatorExited, "exited");
        _checkMix(s, w);
        _pending.stocks = s;
        _pending.weights = w;
        _pending.eta = uint64(block.timestamp) + factory.rebalanceDelay();
        emit RebalanceQueued(s, w, _pending.eta);
        factory.record(msg.sender, 2, 0, 0, 0, navPerShare());
    }

    function cancelRebalance() external onlyCurator {
        delete _pending;
        emit RebalanceCancelled();
    }

    /// @notice Anyone can run an announced rebalance once the notice period is over.
    function executeRebalance() external nonReentrant {
        require(_pending.eta != 0 && block.timestamp >= _pending.eta, "not ready");
        for (uint256 i; i < _stocks.length; i++) {
            uint256 bal = IERC20(_stocks[i]).balanceOf(address(this));
            if (bal > 0) market.sell(_stocks[i], bal, 0, address(this));
        }
        _stocks = _pending.stocks;
        _weights = _pending.weights;
        delete _pending;
        uint256 cash = usdc.balanceOf(address(this));
        uint256 spent;
        for (uint256 i; i < _stocks.length; i++) {
            uint256 part = i == _stocks.length - 1 ? cash - spent : (cash * _weights[i]) / BPS;
            spent += part;
            usdc.approve(address(market), part);
            if (part > 0) market.buy(_stocks[i], part, 0, address(this));
        }
        uint256 nav = navPerShare();
        _checkpoint(nav);
        emit Rebalanced(_stocks, _weights, nav);
        factory.record(msg.sender, 3, 0, 0, 0, nav);
    }

    /// @notice Anyone can stamp today's value into the public track record.
    function checkpoint() external {
        require(totalShares > 0, "empty");
        _checkpoint(navPerShare());
    }

    function _checkpoint(uint256 nav) internal {
        uint256 n = _history.length;
        if (n > 0 && block.timestamp < _history[n - 1].time + 10 minutes) {
            _history[n - 1] = Checkpoint(uint64(block.timestamp), uint192(nav));
        } else {
            _history.push(Checkpoint(uint64(block.timestamp), uint192(nav)));
        }
        emit Checkpointed(uint64(block.timestamp), nav);
    }

    function _checkMix(address[] memory s, uint16[] memory w) internal view {
        require(s.length >= 2 && s.length <= 8 && s.length == w.length, "2 to 8 stocks");
        uint256 sum;
        for (uint256 i; i < s.length; i++) {
            require(market.listed(s[i]), "stock not listed");
            require(w[i] >= 500, "min 5% each");
            for (uint256 j; j < i; j++) require(s[j] != s[i], "duplicate");
            sum += w[i];
        }
        require(sum == BPS, "weights must total 100%");
    }
}

/// @title StackFactory — registry of portfolios, the receipts ledger, and protocol settings.
contract StackFactory {
    IERC20 public immutable usdc;
    IMarket public immutable market;
    address public immutable treasury;
    uint16 public constant protocolShareBps = 2_000; // Stack keeps 20% of the curator's performance fee
    uint16 public constant maxPerfFeeBps = 3_000; // curator fee is capped at 30% of profit
    uint256 public immutable minSeed; // curator's minimum own stake
    uint64 public immutable lockSeconds; // how long the curator stake is locked
    uint64 public immutable rebalanceDelay; // notice before any change of mix

    address[] public vaults;
    mapping(address => bool) public isVault;
    mapping(address => address[]) internal _byCurator;
    mapping(address => string) public handleOf;

    struct Receipt {
        address vault;
        uint8 kind; // 0 deposit, 1 withdraw, 2 rebalance queued, 3 rebalance run
        uint64 time;
        uint256 usdc;
        uint256 shares;
        uint256 fee;
        uint256 navPerShare;
    }

    mapping(address => Receipt[]) internal _receipts;
    mapping(address => bool) public seen;
    uint256 public users;
    uint256 public totalDeposited;
    uint256 public totalWithdrawn;
    uint256 public totalFees;
    uint256 public actions;

    event VaultCreated(address indexed vault, address indexed curator, string name, uint16 perfFeeBps);
    event Activity(address indexed vault, address indexed who, uint8 kind, uint256 usdc, uint256 fee);

    constructor(IERC20 usdc_, IMarket market_, address treasury_, uint256 minSeed_, uint64 lock_, uint64 delay_) {
        usdc = usdc_;
        market = market_;
        treasury = treasury_;
        minSeed = minSeed_;
        lockSeconds = lock_;
        rebalanceDelay = delay_;
    }

    /// @notice Publish a portfolio. You must put in at least `minSeed` of your own money; it is locked.
    function createVault(
        string calldata name,
        string calldata thesis,
        string calldata handle,
        address[] calldata stocks,
        uint16[] calldata weights,
        uint16 perfFeeBps,
        uint256 seedAmount
    ) external returns (address v) {
        require(bytes(name).length > 0 && bytes(name).length <= 40, "name");
        require(perfFeeBps <= maxPerfFeeBps, "fee too high");
        require(seedAmount >= minSeed, "seed below minimum");
        StackVault vault = new StackVault(msg.sender, name, thesis, stocks, weights, perfFeeBps, lockSeconds);
        v = address(vault);
        vaults.push(v);
        isVault[v] = true;
        _byCurator[msg.sender].push(v);
        if (bytes(handle).length > 0) handleOf[msg.sender] = handle;
        require(usdc.transferFrom(msg.sender, v, seedAmount), "seed transfer");
        emit VaultCreated(v, msg.sender, name, perfFeeBps);
        vault.seed(seedAmount);
    }

    function record(address who, uint8 kind, uint256 amount, uint256 shares, uint256 fee, uint256 nav) external {
        require(isVault[msg.sender], "only vaults");
        _receipts[who].push(Receipt(msg.sender, kind, uint64(block.timestamp), amount, shares, fee, nav));
        if (!seen[who]) {
            seen[who] = true;
            users++;
        }
        if (kind == 0) totalDeposited += amount;
        if (kind == 1) totalWithdrawn += amount;
        totalFees += fee;
        actions++;
        emit Activity(msg.sender, who, kind, amount, fee);
    }

    function allVaults() external view returns (address[] memory) {
        return vaults;
    }

    function vaultsOf(address curator) external view returns (address[] memory) {
        return _byCurator[curator];
    }

    function receipts(address who) external view returns (Receipt[] memory) {
        return _receipts[who];
    }

    function stats() external view returns (uint256, uint256, uint256, uint256, uint256, uint256) {
        return (vaults.length, users, totalDeposited, totalWithdrawn, totalFees, actions);
    }
}
