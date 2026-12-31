/** V1 protocol ABIs synced to nanoswap-ecosystem main @ 89f9520e. */
export const NANO_TOKEN_ABI = [
 "function name() view returns (string)", "function symbol() view returns (string)", "function decimals() view returns (uint8)",
 "function totalSupply() view returns (uint256)", "function balanceOf(address) view returns (uint256)",
 "function allowance(address,address) view returns (uint256)", "function approve(address,uint256) returns (bool)",
 "function transfer(address,uint256) returns (bool)", "function transferFrom(address,address,uint256) returns (bool)",
 "function PLATFORM_URL() view returns (string)", "function INITIAL_SUPPLY() view returns (uint256)",
 "function DEVELOPER_ALLOCATION() view returns (uint256)", "function MIGRATION_ALLOCATION() view returns (uint256)",
 "function BURN_FLOOR() view returns (uint256)", "function MAX_TX() view returns (uint256)",
 "function MAX_WALLET() view returns (uint256)", "function BPS() view returns (uint256)",
 "function DEX_TAX_BPS() view returns (uint256)", "function DEAD() view returns (address)",
 "function BURN_INTERVAL() view returns (uint256)", "function BURN_PER_INTERVAL() view returns (uint256)",
 "function developerWallet() view returns (address)", "function developerWalletFinalized() view returns (bool)", "function setDeveloperWallet(address wallet)", "function treasury() view returns (address)",
 "function migrationController() view returns (address)", "function nanoSwapPair() view returns (address)",
 "function autoLiquidityExecutor() view returns (address)", "function tradingLaunched() view returns (bool)",
 "function tradingLaunchedAt() view returns (uint256)", "function postMigrationEnabled() view returns (bool)",
 "function burnPhaseActive() view returns (bool)", "function burnCompleted() view returns (bool)",
 "function txCount() view returns (uint256)", "function taxExempt(address) view returns (bool)",
 "function protocolContracts(address) view returns (bool)", "function cexWallets(address) view returns (bool)",
 "function externalDexPair(address) view returns (bool)",
 "function setMigrationController(address)", "function setTreasury(address)",
 "function setTaxExempt(address,bool)", "function setTaxExemptBatch(address[],bool)",
 "function setExternalDexPair(address,bool)", "function setNanoSwapPair(address)",
 "function setProtocolContract(address,bool)", "function setCexWallet(address,bool)",
 "function setTradingLaunched()", "function enablePostMigration()", "function setBurnPhaseActive(bool)",
 "function setAutoLiquidityExecutor(address)",
 "function processAutoLiquidity(address pair,uint256 amount) returns (uint256 lpBurned)",
 "event MigrationControllerSet(address indexed controller,uint256 reserveTransferred)",
 "event TradingLaunched(uint256 timestamp)", "event PostMigrationEnabled()",
 "event BurnPhaseChanged(bool active,uint256 totalSupply)", "event ExternalDexPairSet(address indexed pair,bool enabled)",
 "event AutoLiquidityExecutorSet(address indexed executor)", "event SwapbackProcessed(address indexed pair,uint256 tokenAmount,uint256 lpBurned)",
 "event VaultBurned(uint256 indexed txCount,uint256 amount,uint256 totalSupply)"
] as const;

export const NANO_MIGRATION_CONTROLLER_ABI = [
 "function BPS() view returns (uint256)", "function TARGET_USD() view returns (uint256)",
 "function PROJECT_MANAGEMENT_USD() view returns (uint256)", "function LIQUIDITY_GRADUATION_USD() view returns (uint256)",
 "function VENUE_COUNT() view returns (uint256)", "function BURN_RESERVE() view returns (uint256)",
 "function LIQUIDITY_RESERVE() view returns (uint256)", "function STABILIZATION_RESERVE() view returns (uint256)",
 "function REWARD_RESERVE() view returns (uint256)", "function MARKET_RESERVE() view returns (uint256)",
 "function FEE_BPS() view returns (uint256)", "function FEE_PAYOUT_USD() view returns (uint256)",
 "function TWAP_WINDOW() view returns (uint256)", "function MAX_OBSERVATION_GAP() view returns (uint256)",
 "function STABILIZE_BPS() view returns (uint256)", "function MAX_POOL_SELL_BPS() view returns (uint256)",
 "function SLIPPAGE_BPS() view returns (uint256)", "function DEAD() view returns (address)",
 "function nano() view returns (address)", "function developerWallet() view returns (address)",
 "function projectManagementWallet() view returns (address)", "function nanoRouter() view returns (address)",
 "function wbnb() view returns (address)", "function priceFeed() view returns (address)",
 "function adapters(uint256) view returns (address)", "function virtualBnbReserve() view returns (uint256)",
 "function virtualNanoReserve() view returns (uint256)", "function marketReserveVault() view returns (address)",
 "function reservesInitialized() view returns (bool)", "function reserveWei() view returns (uint256)",
 "function pendingCurveFees() view returns (uint256)", "function mmVault() view returns (address)", "function treasurySeedCaller() view returns (address)", "function setTreasurySeedCaller(address caller)", "function buyFor(address recipient,uint256 minNanoOut) payable returns (uint256 nanoOut)",
 "function totalCurveFeesToMMVault() view returns (uint256)", "function marketReserve() view returns (uint256)",
 "function graduated() view returns (bool)", "function rewardsHub() view returns (address)",
 "function rewardsVaultFunded() view returns (bool)", "function referencePrice() view returns (uint256)",
 "function lastStabilizationAt() view returns (uint256)", "function twapStartAt() view returns (uint256)",
 "function lastObservationAt() view returns (uint256)", "function lastObservedPrice() view returns (uint256)",
 "function twapCumulative() view returns (uint256)", "function twapSamples() view returns (uint256)",
 "function initializeReserves()", "function setMMVault(address vault)",
 "function setProjectManagementWallet(address wallet)", "function setRewardsHub(address hub)",
 "function onBurnCompleted()", "function targetBnbWei() view returns (uint256)",
 "function quoteBuy(uint256 bnbAmount) view returns (uint256)", "function quoteSell(uint256 nanoAmount) view returns (uint256)",
 "function buy(uint256 minNanoOut) payable returns (uint256 nanoOut)",
 "function sell(uint256 nanoAmount,uint256 minBnbOut) returns (uint256 bnbOut)",
 "function recordTwapObservation()", "function twapPrice() view returns (uint256)",
 "function stabilizeMarket() returns (uint256 nanoSold,uint256 bnbReceived)",
 "event Bought(address indexed buyer,uint256 bnbIn,uint256 nanoOut,uint256 fee)",
 "event Sold(address indexed seller,uint256 nanoIn,uint256 bnbOut,uint256 fee)",
 "event CurveFeePaid(uint256 bnbAmount,uint256 usdValue)",
 "event CurveFeeSplit(uint256 totalFee,uint256 mmVaultAmount,uint256 developerAccrued)",
 "event Graduated(uint256 bnbPerVenue,uint256 nanoPerVenue,uint256 nanoPriceUsdE18)",
 "event TwapObserved(uint256 spotPrice,uint256 twapPrice,uint256 elapsed,uint256 samples)",
 "event Stabilized(uint256 nanoSold,uint256 bnbReceived,uint256 twapPrice,uint256 marketReserve)",
 "event ProjectManagementWalletSet(address indexed wallet)",
 "event ProjectManagementFunded(address indexed wallet,uint256 bnbAmount,uint256 usdValue)",
 "event RewardsHubSet(address indexed hub)", "event RewardsVaultFunded(address indexed hub,uint256 amount)"
] as const;

export const NANO_TREASURY_SPLITTER_ABI = [
 "function BPS() view returns (uint256)", "function DEV_THRESHOLD_USD_E8() view returns (uint256)",
 "function ECOSYSTEM_THRESHOLD_USD_E8() view returns (uint256)", "function MAX_ORACLE_AGE() view returns (uint256)",
 "function adminProfitWallet() view returns (address)", "function nanoToken() view returns (address)",
 "function usdt() view returns (address)", "function wbnb() view returns (address)",
 "function router() view returns (address)", "function bnbUsdFeed() view returns (address)",
 "function slippageBps() view returns (uint16)", "function maxOracleAge() view returns (uint256)",
 "function nanoMMVault() view returns (address)", "function liquidityBuybackReserve() view returns (address)",
 "function asiaRebateHub() view returns (address)", "function keeperGasReserve() view returns (address)",
 "function devAccruedWbnb() view returns (uint256)", "function ecosystemAccruedWbnb() view returns (uint256)",
 "function devAccruedUsdE8() view returns (uint256)", "function ecosystemAccruedUsdE8() view returns (uint256)",
 "function configureSettlement(address wrapped,address dexRouter,address priceFeed,uint16 slippage,uint256 oracleAge)",
 "function configureBuckets(address mm,address liquidity,address asia,address keeper)",
 "function setAdminProfitWallet(address wallet)", "function configureFeeRouters(address[] routers_)", "function feeRouters(uint256) view returns (address)", "function creditERC20Fee(address asset,uint256 amount)",
 "function notifyERC20Fee(address asset,uint256 amount)", "function pendingFeeAmounts(address asset) view returns (uint256)",
 "function processPendingERC20Fees(address asset,uint256 amount) returns (uint256 received)",
 "function notifyFee(address asset,uint256 amount)", "function feeSources(address source) view returns (bool)", "function feeSourceFactories(address factory) view returns (bool)", "function setFeeSource(address source,bool allowed)", "function setFeeSourceFactory(address factory,bool allowed)", "function checkAndSweep()", "function claimDevRevenue()",
 "event LedgerCredited(address indexed source,address indexed asset,uint256 amount,uint256 wbnbReceived,uint256 devShare,uint256 ecosystemShare)",
 "event DevPaid(address indexed recipient,uint256 wbnbAmount,uint256 usdE8,bool automatic)",
 "event EcosystemSwept(uint256 totalWbnb,uint256[4] allocations)",
 "event SettlementConfig(address indexed wbnb,address indexed router,address indexed feed,uint16 slippageBps)",
 "event BucketsConfigured(address mmVault,address liquidityReserve,address asiaHub,address keeperReserve)",
 "event FeeAssetQueued(address indexed asset,uint256 amount,uint256 pendingTotal)",
 "event FeeAssetProcessed(address indexed asset,uint256 amount,uint256 wbnbReceived,address indexed caller)", "event FeeRoutersConfigured(address[] routers)"
] as const;

export const TRI_DEX_ROUTER_ADAPTER_ABI = [
 "function router() view returns (address)", "function nano() view returns (address)",
 "function wbnb() view returns (address)", "function treasury() view returns (address)",
 "function setSlippageBps(uint16 value)", "function addLiquidityFromTreasury(address asset,uint256 amount,address recipient) returns (uint256 usedAsset,uint256 usedNano)",
 "function addLiquidityNative(address token,uint256 tokenAmount,address recipient) payable returns (uint256 usedToken,uint256 usedWbnb,uint256 liquidity)",
 "event TreasuryLiquidity(address indexed asset,uint256 assetUsed,uint256 nanoUsed,address indexed lpRecipient)",
 "event NativeLiquidity(address indexed token,uint256 tokenUsed,uint256 bnbUsed,address indexed lpRecipient)"
] as const;

export const NANO_AGGREGATOR_ROUTER_ABI = [
 "function approvedRouter(address) view returns (bool)", "function setRouter(address router,bool allowed)",
 "function swap(address router,address tokenIn,address tokenOut,uint256 amountIn,uint256 minOut,address[] path,uint256 deadline) returns (uint256[] amounts)"
] as const;

export const NANO_LENS_ABI = [
 "function configure(address nano,address nanoRouter,address pancakeRouter,address biswapRouter,address curve)",
 "function configureAuthoritativeSources(address launchpad,address migrationController)",
 "function snapshot(address[] pairs,address quoteToken,uint256 quoteAmount) view returns (((address pair,address token0,address token1,uint112 reserve0,uint112 reserve1,uint32 updatedAt)[] pools,uint256 curveRaisedUsd,uint256 curveTargetUsd,uint256 promoSpotsRemaining,uint256 nanoSwapPrice,uint256 pancakePrice,uint256 biswapPrice,int256 pancakeSpreadBps,int256 biswapSpreadBps))",
 "event SourcesConfigured(address indexed nano,address indexed launchpad,address indexed migrationController)"
] as const;

export const NANO_BOT_ROUTER_ABI = [
 "function setKeeper(address who,bool enabled)", "function setTreasury(address sink)",
 "function multiSwap((address tokenIn,uint256 amountIn,uint256 minOut,address[] path)[] swaps,uint256 deadline) returns (uint256 totalOut)",
 "function executeTriArb(address[4] path,uint256 amountIn,uint256 minProfitOut,uint256 deadline) returns (uint256 finalOut)",
 "function createTwapOrder(address tokenIn,uint256 amount,uint256 minOutPerSlice,address[] path,uint256 slices,uint256 interval) returns (uint256 id)",
 "function twapExecute(uint256 id) returns (uint256 amountOut)",
 "function atomicBundleSwap((address tokenIn,uint256 amountIn,uint256 minOut,address[] path)[] swaps,uint256 deadline,bytes32 bundleId)",
 "function stealthSwap(address tokenIn,uint256 amountIn,uint256 minOut,address[] path,uint256 deadlineBlock) returns (uint256 amountOut)",
 "function relaySwap(address token,uint256 amount,bytes32 relayId)",
 "function emitNearGraduation(address token,uint256 progressBps,uint256 targetUsd)",
 "function recoverToken(address token,address to,uint256 amount)",
 "event BotBundleExecuted(address indexed account,bytes32 indexed bundleId,uint256 swaps,uint256 feeAmount)",
 "event NearGraduationAlert(address indexed token,uint256 indexed progressBps,uint256 indexed targetUsd)",
 "event TwapOrderCreated(uint256 indexed id,address indexed user,uint256 amount,uint256 slices)",
 "event TwapSliceExecuted(uint256 indexed id,uint256 amountIn,uint256 amountOut,uint256 remaining)",
 "event RelaySwap(address indexed account,address indexed token,uint256 indexed amount,bytes32 relayId)",
 "event StealthSwap(address indexed account,address indexed tokenIn,uint256 amountIn,uint256 fee,uint256 amountOut,uint256 blockNumber)"
] as const;

export const NANO_REBATE_ASIA_HUB_ABI = [
 "function rebateSwap(uint256 amountIn,uint256 minOut,address[] path,uint256 deadline) returns (uint256)",
 "function claimCashback() returns (uint256)", "function claimHoldingBonus(uint64 epoch) returns (uint256)",
 "function publishHolderLoyaltyRoot(uint64 day,bytes32 root)",
 "function claimHolderLoyalty(uint64 day,uint256 amount,bytes32[] proof)",
 "function createEnvelope(bool nativeAsset,uint256 amount,uint32 maxClaims,uint64 expiry) payable returns (uint256)",
 "function claimEnvelope(uint256 id)", "function refundExpiredEnvelope(uint256 id)",
 "function setRewardReserveSource(address source)", "function notifyRewardsFunded(uint256 amount)",
 "event RebateSwap(address indexed user,uint256 volumeUsdE8,uint256 feeEquivalentNano)",
 "event CashbackClaimed(address indexed user,uint64 indexed epoch,uint256 nanoAmount,uint256 volumeUsdE8)",
 "event HoldingBonusClaimed(address indexed user,uint64 indexed epoch,uint256 nanoAmount,uint256 volumeUsdE8)",
 "event HolderLoyaltyRootPublished(uint64 indexed day,bytes32 root)", "event HolderLoyaltyClaimed(address indexed holder,uint64 indexed day,uint256 amount)",
 "event EnvelopeCreated(uint256 indexed id,address indexed creator,address asset,uint256 amount,uint32 maxClaims,uint64 expiry,bool nativeAsset)",
 "event EnvelopeClaimed(uint256 indexed id,address indexed recipient,uint256 amount)", "event EnvelopeRefunded(uint256 indexed id,address indexed creator,uint256 amount)"
] as const;
