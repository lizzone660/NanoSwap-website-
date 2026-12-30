export interface SmartContractTemplate {
  id: string;
  filename: string;
  title: string;
  subtitle: string;
  badge: string;
  compiler: string;
  code: string;
}

export const SMART_CONTRACT_TEMPLATES: SmartContractTemplate[] = [
  {
    id: 'nano-token',
    filename: 'NanoToken.sol',
    title: 'NanoToken ($NANO)',
    subtitle: 'BEP-20 governance & utility token with 0% on-chain NanoSwap tax and 1% external DEX tax.',
    badge: '0% Internal · 1% External',
    compiler: 'Solidity ^0.8.20',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title NanoToken ($NANO)
 * @notice Native decentralized utility token of the NanoSwap BSC ecosystem.
 * @dev 0% tax on NanoSwap native pools and protocol vaults.
 *      1% (100 bps) tax when traded on registered external DEX pairs
 *      (PancakeSwap & Biswap), routing proceeds directly to NanoTreasurySplitter.
 */
contract NanoToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 1e18;
    uint256 public constant BPS_DENOMINATOR = 10_000;

    uint256 public externalDexTaxBps = 100; // 1.00% external DEX tax
    address public treasurySplitter;

    mapping(address => bool) public isNanoSwapPair;
    mapping(address => bool) public isProtocolExempt;
    mapping(address => bool) public isExternalDexPair;

    event TreasuryUpdated(address indexed treasury);
    event TaxUpdated(uint256 newTaxBps);
    event NanoSwapPairSet(address indexed pair, bool status);
    event ExternalDexPairSet(address indexed pair, bool status);
    event ExternalTaxCollected(address indexed from, address indexed to, uint256 amount);

    constructor(address _treasurySplitter) ERC20("NanoSwap", "NANO") Ownable(msg.sender) {
        require(_treasurySplitter != address(0), "Invalid treasury");
        treasurySplitter = _treasurySplitter;
        isProtocolExempt[msg.sender] = true;
        isProtocolExempt[_treasurySplitter] = true;
        _mint(msg.sender, MAX_SUPPLY);
    }

    function setTreasurySplitter(address _treasury) external onlyOwner {
        require(_treasury != address(0), "Zero address");
        treasurySplitter = _treasury;
        isProtocolExempt[_treasury] = true;
        emit TreasuryUpdated(_treasury);
    }

    function setExternalDexTaxBps(uint256 _taxBps) external onlyOwner {
        require(_taxBps <= 300, "Max 3% tax cap");
        externalDexTaxBps = _taxBps;
        emit TaxUpdated(_taxBps);
    }

    function setNanoSwapPair(address pair, bool status) external onlyOwner {
        isNanoSwapPair[pair] = status;
        emit NanoSwapPairSet(pair, status);
    }

    function setExternalDexPair(address pair, bool status) external onlyOwner {
        isExternalDexPair[pair] = status;
        emit ExternalDexPairSet(pair, status);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (
            from == address(0) ||
            to == address(0) ||
            isProtocolExempt[from] ||
            isProtocolExempt[to] ||
            isNanoSwapPair[from] ||
            isNanoSwapPair[to]
        ) {
            super._update(from, to, value);
            return;
        }

        bool isExternalTrade = isExternalDexPair[from] || isExternalDexPair[to];
        if (isExternalTrade && externalDexTaxBps > 0 && treasurySplitter != address(0)) {
            uint256 taxAmount = (value * externalDexTaxBps) / BPS_DENOMINATOR;
            if (taxAmount > 0) {
                super._update(from, treasurySplitter, taxAmount);
                emit ExternalTaxCollected(from, to, taxAmount);
                super._update(from, to, value - taxAmount);
                return;
            }
        }

        super._update(from, to, value);
    }
}
`,
  },
  {
    id: 'nano-launchpad',
    filename: 'NanoLaunchpad.sol',
    title: 'NanoLaunchpad · Production V1',
    subtitle: 'PROMO_COUNT 50 · $50 USD migration fee · 25 bps paid-curve fee after promo · fixed 24 BNB reserve.',
    badge: '50 Promo · $50 Migration',
    compiler: 'Solidity ^0.8.20',
    code: `// Production interface reference — canonical source: nanoswap-ecosystem @ ad9e0b85.
contract NanoLaunchpad {
    uint256 public constant PROMO_COUNT = 50;
    function totalCreated() external view returns (uint256);
    function curveCount() external view returns (uint256);
    function curveFeeBpsForIndex(uint256 index) public pure returns (uint16);
    function migrationFeeUsdE8ForIndex(uint256 index) public pure returns (uint256) { return 5_000_000_000; }
    function minimumDevBuyWei() public view returns (uint256);
    function minimumPromoDevBuyWei() public view returns (uint256);
    function createToken(string name_, string symbol_, uint256 supply, uint16 buyTax, uint16 sellTax, uint16 maxWalletBps) external payable returns (address token, address curve);
    function createTokenWithDexSelection(string name_, string symbol_, uint256 supply, uint16 buyTax, uint16 sellTax, uint16 maxWalletBps, uint8 selectedDexMask) external payable returns (address token, address curve);
    function createTokenFor(address creator, string name_, string symbol_, uint256 supply, uint16 buyTax, uint16 sellTax, uint16 maxWalletBps) external payable returns (address token, address curve);
}
contract NanoBondingCurve {
    uint256 public constant TARGET_RESERVE = 24 ether;
    function quoteBuy(uint256 amount) public view returns (uint256);
    function quoteSell(uint256 amount) public view returns (uint256);
    function buy(uint256 minTokensOut) external payable returns (uint256);
    function buyFor(address receiver, uint256 minTokensOut) external payable returns (uint256);
    function sell(uint256 amount, uint256 minBnbOut) external returns (uint256);
    function setSelectedDexMask(uint8 mask) external;
}`,
  },
  {
    id: 'nano-dex-pair',
    filename: 'NanoDexPair.sol',
    title: 'NanoDexPair.sol',
    subtitle: 'Constant-product AMM pair (0.10% standard / 0.00% stablecoin swaps) with silent background ERC-3156 liquidity engine.',
    badge: '0.10% Swap · 0.00% Stable',
    compiler: 'Solidity ^0.8.20',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/interfaces/IERC3156FlashLender.sol";
import "@openzeppelin/contracts/interfaces/IERC3156FlashBorrower.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title NanoDexPair
 * @notice Global cheapest AMM pair: 0.00% fee on stablecoin pairs (USDT/USDC)
 *         and 0.10% on standard pairs (60% cheaper than PancakeSwap).
 */
contract NanoDexPair is IERC3156FlashLender, ReentrancyGuard {
    bytes32 public constant CALLBACK_SUCCESS =
        keccak256("ERC3156FlashBorrower.onFlashLoan");

    uint256 public constant FEE_DENOMINATOR = 100_000;
    uint256 public constant STABLE_SWAP_FEE_NUMERATOR = 0; // 0.00% stablecoin fee
    uint256 public constant SWAP_FEE_NUMERATOR = 100;      // 0.10% standard swap fee
    uint256 public constant FLASH_FEE_NUMERATOR = 25;      // 0.025% background settlement fee

    address public immutable token0;
    address public immutable token1;
    address public immutable treasurySplitter;

    uint112 private reserve0;
    uint112 private reserve1;

    event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out);
    event FlashSettled(address indexed borrower, address indexed token, uint256 amount, uint256 fee);

    constructor(address _token0, address _token1, address _treasury) {
        token0 = _token0;
        token1 = _token1;
        treasurySplitter = _treasury;
    }

    function maxFlashLoan(address token) external view override returns (uint256) {
        if (token != token0 && token != token1) return 0;
        return IERC20(token).balanceOf(address(this));
    }

    function flashFee(address token, uint256 amount) public view override returns (uint256) {
        require(token == token0 || token == token1, "Unsupported token");
        return (amount * FLASH_FEE_NUMERATOR) / FEE_DENOMINATOR;
    }

    function flashLoan(
        IERC3156FlashBorrower receiver,
        address token,
        uint256 amount,
        bytes calldata data
    ) external override nonReentrant returns (bool) {
        require(token == token0 || token == token1, "Unsupported token");
        uint256 fee = flashFee(token, amount);
        require(IERC20(token).transfer(address(receiver), amount), "Transfer failed");
        require(
            receiver.onFlashLoan(msg.sender, token, amount, fee, data) == CALLBACK_SUCCESS,
            "Invalid callback"
        );
        require(
            IERC20(token).transferFrom(address(receiver), address(this), amount + fee),
            "Repay failed"
        );
        if (fee > 0 && treasurySplitter != address(0)) {
            IERC20(token).transfer(treasurySplitter, fee);
        }
        emit FlashSettled(address(receiver), token, amount, fee);
        return true;
    }

    function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut) public pure returns (uint256) {
        require(amountIn > 0 && reserveIn > 0 && reserveOut > 0, "Invalid reserves");
        uint256 amountInWithFee = amountIn * (FEE_DENOMINATOR - SWAP_FEE_NUMERATOR);
        return (amountInWithFee * reserveOut) / ((reserveIn * FEE_DENOMINATOR) + amountInWithFee);
    }

    function getReserves() external view returns (uint112, uint112) {
        return (reserve0, reserve1);
    }
}
`,
  },
  {
    id: 'nano-treasury',
    filename: 'NanoTreasurySplitter.sol',
    title: 'NanoTreasurySplitter.sol',
    subtitle: 'Automated $25-$50 USDT threshold splitter: 50% Protocol Reserve, 25% NanoSwap LP, 25% External LP.',
    badge: '50 / 25 / 25 Flywheel',
    compiler: 'Solidity ^0.8.20',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract NanoTreasurySplitter is ReentrancyGuard {
    IERC20 public immutable usdt;
    address public protocolVault;
    address public nanoSwapLpVault;
    address public pancakeLpVault;
    address public biswapLpVault;

    uint256 public splitThresholdUsdt = 25 * 1e18;
    uint256 public totalDistributedUsdt;

    event TreasurySplitExecuted(uint256 totalUsdt, uint256 vaultShare, uint256 nanoLpShare, uint256 externalLpShare);

    constructor(
        address _usdt,
        address _protocolVault,
        address _nanoSwapLpVault,
        address _pancakeLpVault,
        address _biswapLpVault
    ) {
        usdt = IERC20(_usdt);
        protocolVault = _protocolVault;
        nanoSwapLpVault = _nanoSwapLpVault;
        pancakeLpVault = _pancakeLpVault;
        biswapLpVault = _biswapLpVault;
    }

    function executeSplit() external nonReentrant {
        uint256 balance = usdt.balanceOf(address(this));
        require(balance >= splitThresholdUsdt, "Below threshold");

        uint256 vaultShare = (balance * 50) / 100;
        uint256 nanoLpShare = (balance * 25) / 100;
        uint256 externalShare = balance - vaultShare - nanoLpShare;

        require(usdt.transfer(protocolVault, vaultShare), "Vault transfer failed");
        require(usdt.transfer(nanoSwapLpVault, nanoLpShare), "Nano LP failed");
        require(usdt.transfer(pancakeLpVault, externalShare / 2), "Pancake LP failed");
        require(usdt.transfer(biswapLpVault, externalShare - (externalShare / 2)), "Biswap LP failed");

        totalDistributedUsdt += balance;
        emit TreasurySplitExecuted(balance, vaultShare, nanoLpShare, externalShare);
    }
}
`,
  },
];
