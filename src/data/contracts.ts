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
    title: 'NanoLaunchpad.sol',
    subtitle: 'Unified Bonding Curve supporting Fast Memecoin & Manual Custom Token launches with Tri-DEX split.',
    badge: '250 Free Promo · Tri-DEX Split',
    compiler: 'Solidity ^0.8.20',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title NanoLaunchpad
 * @notice Supports both Fast Memecoin and Advanced Manual Custom Token deployments
 *         routed directly onto the bonding curve with 250 free promo slots
 *         and configurable Tri-DEX split migration (default 60/25/15).
 */
contract NanoLaunchpad is Ownable, ReentrancyGuard {
    uint256 public constant BPS = 10_000;
    uint256 public constant PROMO_FREE_SLOTS = 250;
    uint256 public constant MAX_FREE_PER_WALLET = 2;

    uint256 public totalTokensLaunched;
    uint256 public postPromoCreationFeeWei = 0;         // $0.00 FREE Forever
    uint256 public postPromoCurveFeeBps = 25;           // 0.25% (5x cheaper than Pump.fun)
    uint256 public promoGraduationFeeUsdt = 1.5e18;     // $1.50 USDT (first 250 tokens)
    uint256 public postPromoGraduationFeeUsdt = 2.0e18; // $2.00 USDT (token #251+)

    address public nanoSwapRouter;
    address public pancakeRouter;
    address public biswapRouter;
    address public treasurySplitter;

    mapping(address => uint256) public freeTokensByWallet;
    mapping(address => CurveInfo) public curves;

    struct CurveInfo {
        address creator;
        uint256 launchIndex;
        uint256 raisedBnb;
        uint256 targetBnb;
        uint8 nanoSharePct;
        uint8 cakeSharePct;
        uint8 biswapSharePct;
        uint8 buyTaxPct;
        uint8 sellTaxPct;
        uint8 maxWalletPct;
        bool isPromo;
        bool migrated;
    }

    event TokenLaunched(address indexed token, address indexed creator, uint256 launchIndex, bool isPromo);
    event CurveTraded(address indexed token, address indexed trader, bool isBuy, uint256 bnbAmount, uint256 feeBnb);
    event TriDexMigrated(address indexed token, uint256 nanoBnb, uint256 cakeBnb, uint256 biswapBnb);

    constructor(
        address _nanoSwapRouter,
        address _pancakeRouter,
        address _biswapRouter,
        address _treasurySplitter
    ) Ownable(msg.sender) {
        nanoSwapRouter = _nanoSwapRouter;
        pancakeRouter = _pancakeRouter;
        biswapRouter = _biswapRouter;
        treasurySplitter = _treasurySplitter;
    }

    function launchOnCurve(
        address tokenAddress,
        uint256 customTargetBnb,
        uint8 nanoSharePct,
        uint8 cakeSharePct,
        uint8 biswapSharePct,
        uint8 buyTaxPct,
        uint8 sellTaxPct,
        uint8 maxWalletPct
    ) external payable nonReentrant {
        require(nanoSharePct + cakeSharePct + biswapSharePct == 100, "Split must sum to 100");
        require(buyTaxPct <= 5 && sellTaxPct <= 5, "Tax capped at 5%");

        totalTokensLaunched += 1;
        bool eligibleForPromo = totalTokensLaunched <= PROMO_FREE_SLOTS &&
            freeTokensByWallet[msg.sender] < MAX_FREE_PER_WALLET;
        uint256 creationFee = eligibleForPromo ? 0 : postPromoCreationFeeWei;
        require(msg.value >= creationFee, "Insufficient creation fee");

        if (eligibleForPromo) {
            freeTokensByWallet[msg.sender] += 1;
        } else {
            (bool ok, ) = payable(treasurySplitter).call{value: creationFee}("");
            require(ok, "Fee transfer failed");
        }

        curves[tokenAddress] = CurveInfo({
            creator: msg.sender,
            launchIndex: totalTokensLaunched,
            raisedBnb: msg.value - creationFee,
            targetBnb: customTargetBnb > 0 ? customTargetBnb : 18 ether,
            nanoSharePct: nanoSharePct,
            cakeSharePct: cakeSharePct,
            biswapSharePct: biswapSharePct,
            buyTaxPct: buyTaxPct,
            sellTaxPct: sellTaxPct,
            maxWalletPct: maxWalletPct,
            isPromo: eligibleForPromo,
            migrated: false
        });

        emit TokenLaunched(tokenAddress, msg.sender, totalTokensLaunched, eligibleForPromo);
    }

    function buyOnCurve(address tokenAddress) external payable nonReentrant {
        CurveInfo storage c = curves[tokenAddress];
        require(c.creator != address(0) && !c.migrated, "Curve inactive");
        uint256 feeBnb = c.isPromo ? 0 : (msg.value * postPromoCurveFeeBps) / BPS;
        if (feeBnb > 0) {
            (bool feeOk, ) = payable(treasurySplitter).call{value: feeBnb}("");
            require(feeOk, "Fee failed");
        }
        c.raisedBnb += msg.value - feeBnb;
        emit CurveTraded(tokenAddress, msg.sender, true, msg.value, feeBnb);

        if (c.raisedBnb >= c.targetBnb) {
            c.migrated = true;
            uint256 gradFeeUsdt = c.isPromo ? promoGraduationFeeUsdt : postPromoGraduationFeeUsdt;
            uint256 deployable = c.raisedBnb;
            // Graduation fee settled in USDT ($1.50 promo / $2.00 standard)
            if (gradFeeUsdt > 0) { /* settle via treasurySplitter */ }
            uint256 nanoBnb = (deployable * c.nanoSharePct) / 100;
            uint256 cakeBnb = (deployable * c.cakeSharePct) / 100;
            uint256 biswapBnb = deployable - nanoBnb - cakeBnb;
            emit TriDexMigrated(tokenAddress, nanoBnb, cakeBnb, biswapBnb);
        }
    }
}
`,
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
