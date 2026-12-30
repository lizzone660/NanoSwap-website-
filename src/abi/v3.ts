/** NanoSwap V3 ABIs. Deployment addresses are maintained separately per chain. */
export const NANO_V3_SINGLETON_POOL_ABI = [
 "function wbnb() view returns (address)","function treasury() view returns (address)","function nextPoolId() view returns (uint256)",
 "function pools(uint256) view returns (address token,uint112 wbnbReserve,uint112 tokenReserve,uint24 fee,uint24 volatilityFee,bool enabled)",
 "function createPool(address token,uint24 fee) returns (uint256)","function addLiquidity(uint256 id,uint256 wbnbAmount,uint256 tokenAmount)",
 "function swapExactInput(uint256 id,bool wbnbForToken,uint256 amountIn,uint256 minOut,address recipient) returns (uint256)",
 "function multiHopSwap(uint256[] poolIds,bool[] directions,uint256 amountIn,uint256 minOut,address recipient) returns (uint256)",
 "function flashLoan(address receiver,address token,uint256 amount,bytes data)",
 "function flashContextSwapExactInput(uint256 id,bool wbnbForToken,uint256 amountIn,uint256 minOut,address recipient) returns (uint256)",
 "function setHook(address hook,bool enabled)","function setJitProvider(address provider,bool enabled)","function setDynamicFee(uint256 id,uint24 extra)",
 "event PoolCreated(uint256 indexed poolId,address indexed token,uint24 fee)",
 "event Swap(uint256 indexed poolId,address indexed sender,address indexed recipient,bool wbnbForToken,uint256 amountIn,uint256 amountOut,uint256 fee)",
 "event FlashLoan(address indexed receiver,address indexed token,uint256 amount,uint256 fee)"
] as const;

export const NANO_V3_YIELD_ENGINE_ABI = [
 "function wbnb() view returns (address)","function usdt() view returns (address)","function treasury() view returns (address)",
 "function leverageAdapter() view returns (address)","function setLeverageAdapter(address adapter)",
 "function vaults(uint256) view returns (address asset,address manager,uint128 totalAssets,uint128 totalShares,bool enabled)",
 "function shares(uint256,address) view returns (uint256)","function createAlmVault(address asset) returns (uint256)",
 "function depositAlm(uint256 id,uint128 amount) returns (uint256)","function withdrawAlm(uint256 id,uint128 shares) returns (uint256)",
 "function recordAlmYield(uint256 id,uint128 amount)","function compoundAlmYield(uint256 id) returns (uint256)",
 "function executeFlashLeverageLoop(uint256 id,uint256 initialAmount,uint8 loops) returns (uint256 collateralValue,uint256 debtValue)",
 "function rebalanceDeltaNeutral(uint256 id,int256 fundingDelta)","function mintPtYt(uint256 id,uint256 amount)",
 "function transferPt(uint256 id,address to,uint256 amount)","function transferYt(uint256 id,address to,uint256 amount)",
 "function redeemPtYt(uint256 id,uint256 amount)","function principalTokenBalance(uint256,address) view returns (uint256)",
 "function yieldTokenBalance(uint256,address) view returns (uint256)","function ptYtReserve(uint256) view returns (uint256)",
 "function createPrediction(uint64 closesAt) returns (uint256)","function stakePrediction(uint256 id,bool yes,uint128 amount)",
 "function settlePrediction(uint256 id,uint8 outcome)","function claimPrediction(uint256 id) returns (uint256)",
 "function createBridgeEscrow(address recipient,bytes32 destination,address asset,uint128 amount,uint64 expiry) returns (uint256)",
 "function completeBridgeEscrowWithAttestations(uint256 id,bytes[] signatures)","function refundBridgeEscrow(uint256 id)",
 "function setTwapPublisher(address publisher,bool allowed)","function updateTwap(address asset,uint192 price)",
 "function consultTwap(address asset) view returns (uint256 price,uint256 age,uint256 cumulative)",
 "function registerService(bytes32 metadataHash,uint128 fee) returns (uint256)","function deactivateService(uint256 id)",
 "function createBuybackAuction(address nano,uint128 nanoAmount,uint64 deadlineAt) returns (uint256)",
 "function fundBuybackAuction(uint256 id,uint128 wbnbAmount)","function settleBuybackAuction(uint256 id)",
 "event VaultCreated(uint256 indexed id,address asset,address manager)","event VaultDeposit(uint256 indexed id,address indexed user,uint256 assets,uint256 shares)",
 "event VaultWithdraw(uint256 indexed id,address indexed user,uint256 assets,uint256 shares)",
 "event TwapUpdated(address indexed asset,uint256 price,uint256 cumulative)"
] as const;

export const NANO_V3_DERIVATIVES_ABI = [
 "function wbnb() view returns (address)","function treasury() view returns (address)","function oracleSigner() view returns (address)",
 "function oracleFeed() view returns (address)","function oraclePriceWbnb() view returns (uint256)",
 "function authorizedHedgeAdapters(address) view returns (bool)","function setAuthorizedHedgeAdapter(address adapter,bool allowed)",
 "function setOracleFeed(address feed)","function setOraclePriceWbnb(uint256 priceWbnb)","function refreshOraclePriceWbnb() returns (uint256)",
 "function accountKey(address trader,uint32 subId) pure returns (bytes32)","function subAccountMargin(bytes32) view returns (uint256)",
 "function depositMargin(uint32 subId,uint256 amount)","function depositMarginFor(address account,uint32 subId,uint256 amount)",
 "function withdrawMargin(uint32 subId,uint256 amount)","function openPerp(uint32 subId,uint128 notional,uint8 leverage,bool isLong) returns (bytes32)",
 "function closePerp(bytes32 key,int128 pnl)","function openHedge(address account,uint32 subId,uint128 notional,uint8 leverage,bool isLong) returns (bytes32)",
 "function closeHedge(bytes32 key) returns (int128 pnl)","function adjustHedge(bytes32 key,uint128 newNotional,uint8 newLeverage,bool newIsLong) returns (bytes32)",
 "event PositionOpened(bytes32 indexed key,address indexed trader,uint8 leverage,bool isLong,uint256 collateral,uint256 notional,uint256 fee)",
 "event PositionClosed(bytes32 indexed key,address indexed trader,uint256 payout,int128 pnl)"
] as const;

export const NANO_V3_YIELD_ADAPTER_ABI = [
 "function engine() view returns (address)","function pool() view returns (address)","function derivatives() view returns (address)",
 "function treasury() view returns (address)","function wbnb() view returns (address)","function strategyPoolId() view returns (uint256)",
 "function minTokenOut() view returns (uint256)","function minWbnbOut() view returns (uint256)","function lendingReserve() view returns (uint256)",
 "function setStrategyPool(uint256 id,uint256 minToken,uint256 minWrapped)","function depositLendingReserve(uint256 amount)",
 "function withdrawLendingReserve(uint256 amount,address to)",
 "function executeLoop(address token,uint256 initialAmount,uint8 loops) returns (uint256 collateralValue,uint256 debtValue)",
 "function buybackAndBurn(uint256 poolId,uint256 wbnbAmount,uint256 minAmountOut) returns (uint256 burned)",
 "function settleBuybackAuction(uint256 poolId,uint256 wbnbAmount,uint256 minAmountOut) returns (uint256)",
 "function createReceiptPair(uint256 vaultId) returns (address pt,address yt)",
 "function receiptPairs(uint256) view returns (address asset,address pt,address yt,bool exists)",
 "function depositPtYt(uint256 vaultId,uint256 amount)","function redeemPtYt(uint256 vaultId,uint256 amount)",
 "function compoundAlmYield(uint256 vaultId) returns (uint256)",
 "function rebalanceDeltaNeutral(uint256 vaultId,address account,uint32 subId,uint256 margin,uint128 notional,uint8 leverage,bool spotIsLong) returns (bytes32)",
 "function closeDeltaNeutralHedge(uint256 vaultId)","function hedgePosition(uint256) view returns (bytes32)",
 "event FlashLoopExecuted(uint256 indexed poolId,uint8 loops,uint256 exposure,uint256 flashDebt,uint256 fee)",
 "event BuybackBurned(uint256 indexed poolId,address indexed token,uint256 wbnbIn,uint256 tokenBurned)",
 "event ReceiptPairCreated(uint256 indexed vaultId,address pt,address yt)",
 "event HedgeRebalanced(uint256 indexed vaultId,address indexed account,bytes32 positionKey,bool isLong,uint256 notional)"
] as const;

export const NANO_V3_RECEIPT_TOKEN_ABI = [
 "function name() view returns (string)","function symbol() view returns (string)","function decimals() view returns (uint8)",
 "function totalSupply() view returns (uint256)","function balanceOf(address) view returns (uint256)",
 "function allowance(address,address) view returns (uint256)","function approve(address,uint256) returns (bool)",
 "function transfer(address,uint256) returns (bool)","function transferFrom(address,address,uint256) returns (bool)",
 "function minter() view returns (address)","function mint(address,uint256)","function burn(address,uint256)"
] as const;

export const NANO_V3_ABIS = {
 singletonPool:NANO_V3_SINGLETON_POOL_ABI,yieldEngine:NANO_V3_YIELD_ENGINE_ABI,
 derivatives:NANO_V3_DERIVATIVES_ABI,yieldAdapter:NANO_V3_YIELD_ADAPTER_ABI,receiptToken:NANO_V3_RECEIPT_TOKEN_ABI
} as const;
