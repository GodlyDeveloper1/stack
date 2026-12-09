// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title TestUSDC — testnet stand-in for USDC on Base. No value.
/// @notice Anyone can claim 1,000 tUSDC every 24 hours. The market can mint and burn to settle trades.
contract TestUSDC is ERC20 {
    address public immutable market;
    uint256 public constant DRIP = 1_000e6;
    uint256 public constant DRIP_EVERY = 1 days;
    mapping(address => uint256) public lastDrip;

    event Dripped(address indexed to, uint256 amount);

    constructor(address market_) ERC20("Stack Test USDC", "tUSDC") {
        market = market_;
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function faucet() external {
        require(block.timestamp >= lastDrip[msg.sender] + DRIP_EVERY, "faucet: come back later");
        lastDrip[msg.sender] = block.timestamp;
        _mint(msg.sender, DRIP);
        emit Dripped(msg.sender, DRIP);
    }

    function mint(address to, uint256 amount) external {
        require(msg.sender == market, "only market");
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external {
        require(msg.sender == market, "only market");
        _burn(from, amount);
    }
}

/// @title TestStock — testnet stand-in that mirrors one Coinbase tokenized stock (B20) on Base mainnet.
/// @dev Not a security, not issued by Coinbase, no rights in any company. 8 decimals like the real tokens.
contract TestStock is ERC20 {
    address public immutable market;
    address public immutable mainnetToken;
    address public immutable mainnetNavFeed;

    constructor(string memory name_, string memory symbol_, address mainnetToken_, address feed_)
        ERC20(name_, symbol_)
    {
        market = msg.sender;
        mainnetToken = mainnetToken_;
        mainnetNavFeed = feed_;
    }

    function decimals() public pure override returns (uint8) {
        return 8;
    }

    function mint(address to, uint256 amount) external {
        require(msg.sender == market, "only market");
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external {
        require(msg.sender == market, "only market");
        _burn(from, amount);
    }
}

/// @title StockMarket — testnet execution venue for Stack.
/// @notice Buys and sells test stocks against tUSDC at a price mirrored from the Chainlink NAV feed of the
///         matching Coinbase tokenized stock on Base mainnet. On mainnet this contract is replaced by an
///         adapter that routes through Aerodrome; the vault code does not change.
contract StockMarket {
    uint256 public constant FEE_BPS = 10; // 0.10% per trade, like a DEX swap fee
    uint256 private constant PRICE_TO_USDC = 1e10; // price 1e8 * shares 1e8 / 1e10 = usdc 1e6

    address public owner;
    address public updater;
    TestUSDC public usdc;
    address[] public stocks;
    mapping(address => uint256) public price; // USD per whole share, 8 decimals (Chainlink format)
    mapping(address => uint256) public priceUpdatedAt;
    mapping(address => bool) public listed;

    event Listed(address indexed stock, string symbol, address mainnetToken, address mainnetNavFeed);
    event PriceSet(address indexed stock, uint256 price);
    event Trade(address indexed trader, address indexed stock, bool buy, uint256 usdcAmount, uint256 shares);

    modifier onlyOwner() {
        require(msg.sender == owner, "only owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        updater = msg.sender;
    }

    function setUsdc(TestUSDC usdc_) external onlyOwner {
        require(address(usdc) == address(0), "set");
        require(usdc_.market() == address(this), "wrong market");
        usdc = usdc_;
    }

    function setUpdater(address u) external onlyOwner {
        updater = u;
    }

    function transferOwnership(address o) external onlyOwner {
        owner = o;
    }

    function listStocks(
        string[] calldata names,
        string[] calldata symbols,
        address[] calldata mainnetTokens,
        address[] calldata feeds,
        uint256[] calldata prices
    ) external onlyOwner {
        for (uint256 i; i < names.length; i++) {
            TestStock s = new TestStock(names[i], symbols[i], mainnetTokens[i], feeds[i]);
            address a = address(s);
            stocks.push(a);
            listed[a] = true;
            price[a] = prices[i];
            priceUpdatedAt[a] = block.timestamp;
            emit Listed(a, symbols[i], mainnetTokens[i], feeds[i]);
            emit PriceSet(a, prices[i]);
        }
    }

    /// @notice Mirror prices from mainnet Chainlink NAV feeds. Owner or updater only.
    function setPrices(address[] calldata s, uint256[] calldata p) external {
        require(msg.sender == owner || msg.sender == updater, "not updater");
        for (uint256 i; i < s.length; i++) {
            require(listed[s[i]] && p[i] > 0, "bad");
            price[s[i]] = p[i];
            priceUpdatedAt[s[i]] = block.timestamp;
            emit PriceSet(s[i], p[i]);
        }
    }

    function allStocks() external view returns (address[] memory) {
        return stocks;
    }

    function quoteBuy(address stock, uint256 usdcIn) public view returns (uint256 shares) {
        uint256 net = usdcIn - (usdcIn * FEE_BPS) / 10_000;
        shares = (net * PRICE_TO_USDC) / price[stock];
    }

    function quoteSell(address stock, uint256 shares) public view returns (uint256 usdcOut) {
        uint256 gross = (shares * price[stock]) / PRICE_TO_USDC;
        usdcOut = gross - (gross * FEE_BPS) / 10_000;
    }

    function value(address stock, uint256 shares) public view returns (uint256) {
        return (shares * price[stock]) / PRICE_TO_USDC;
    }

    function buy(address stock, uint256 usdcIn, uint256 minShares, address to) external returns (uint256 shares) {
        require(listed[stock], "not listed");
        shares = quoteBuy(stock, usdcIn);
        require(shares >= minShares && shares > 0, "slippage");
        usdc.burn(msg.sender, usdcIn);
        TestStock(stock).mint(to, shares);
        emit Trade(to, stock, true, usdcIn, shares);
    }

    function sell(address stock, uint256 shares, uint256 minUsdc, address to) external returns (uint256 usdcOut) {
        require(listed[stock], "not listed");
        usdcOut = quoteSell(stock, shares);
        require(usdcOut >= minUsdc, "slippage");
        TestStock(stock).burn(msg.sender, shares);
        usdc.mint(to, usdcOut);
        emit Trade(msg.sender, stock, false, usdcOut, shares);
    }
}
